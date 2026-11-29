"""Baut worker.js, wrangler.jsonc und .assetsignore für «Angaben automatisch ausfüllen» (Cloudflare Workers AI, Gratis-Kontingent).
Aufruf: python3 werkzeug/ai_worker.py <worker-name>   (im Repo-Ordner, nach dem Bauen von index.html)"""
import json, re, sys, os
name = sys.argv[1]
s = open("index.html", encoding="utf-8").read()
def grab(pat):
    m = re.search(pat, s, re.S); assert m, pat; return m.group(0)
consts = "\n".join([grab(r"const TYPEN=\[[^\]]*\];"), grab(r"const FLOR_T=\[[^\]]*\];"), grab(r"const VERW=\[[^\]]*\];"),
                    grab(r"const COL=\{.*?\};")])
prompt = grab(r"/\*AI-SHARED\*/.*?/\*/AI-SHARED\*/") + "\n" + grab(r"const WK_VQ=la=>`.*?`;") + "\n" + grab(r"const WK_TN=\{.*?\};") + "\n" + grab(r"const wkQ=\(la,typ\)=>[^\n]*;") + "\n" + grab(r"const wkWord=t=>\{.*?\};") + "\n" + grab(r"/\*CHK-SHARED\*/.*?/\*/CHK-SHARED\*/")
worker = consts + "\n" + prompt + r'''
/* Gratis-Modelle von Cloudflare Workers AI, das stärkste zuerst. gpt-oss-120b kennt Pflanzen am besten (mit etwas Nachdenken: effort medium). */
const FREE_MODELS = ["@cf/openai/gpt-oss-120b", "@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/meta/llama-4-scout-17b-16e-instruct"];
const filled = o => o ? Object.keys(o).filter(k => Array.isArray(o[k]) ? o[k].length : !!o[k]).length : 0;
function pickJson(t) {
  if (t && typeof t === "object" && !Array.isArray(t) && (t.la || t.de || t.unbekannt)) return t;
  t = String(t || ""); const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
}
/* Text aus den verschiedenen Antwortformen holen (response / output_text / choices) */
function textOf(r) {
  if (!r) return "";
  if (typeof r === "string") return r;
  if (r.response) return r.response;
  if (r.output_text) return r.output_text;
  if (Array.isArray(r.output)) for (const it of r.output) for (const c of (it.content || [])) if (c.type === "output_text" && c.text) return c.text;
  if (r.choices && r.choices[0] && r.choices[0].message) return r.choices[0].message.content || "";
  return "";
}
async function askClaude(env, prompt) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: env.CLAUDE_MODEL || "claude-sonnet-5-5", max_tokens: 900, messages: [{ role: "user", content: prompt }] })
  });
  if (!r.ok) throw Object.assign(new Error("Claude " + r.status), { status: r.status });
  const j = await r.json();
  return pickJson((j.content || []).map(c => c.text || "").join(""));
}
/* Antwort jedes Modells sofort streng prüfen (aiNorm). Sagt das Modell «unbekannt», wird nicht beim nächsten Modell geraten.
   Ist die Antwort leer oder unbrauchbar, kommt das nächste Modell; die vollständigste Antwort gewinnt. */
async function askFree(env, prompt, la, facts) {
  let last = null, best = null;
  for (const m of FREE_MODELS) {
    try {
      const r = m.includes("gpt-oss")
        ? await env.AI.run(m, { input: prompt, reasoning: { effort: "medium" } })
        : await env.AI.run(m, { messages: [{ role: "user", content: prompt }], max_tokens: 900, temperature: 0.1 });
      const raw = pickJson(textOf(r));
      if (raw && raw.unbekannt) return best || { unbekannt: true };
      const o = aiNorm(raw, la, facts);
      if (o && filled(o) > filled(best)) best = o;
      if (best && filled(best) >= 11) return best;
    } catch (e) { last = e; }
  }
  if (best) return best;
  if (last) throw last;
  return null;
}
/* ---- Fotos prüfen: was zeigt ein Foto? Zwei Stufen (Gratis-Kontingent von Cloudflare):
   1) schnelles Bildmodell (Llama 3.2 Vision) schaut jedes Foto an.
   2) Stimmt seine Antwort nicht mit der Quelle überein, ist sie «anderes» oder kommt das Foto aus einer unsicheren Quelle,
      entscheidet das stärkere Modell (Llama 4 Scout). ---- */
const VISION = "@cf/meta/llama-3.2-11b-vision-instruct";
const VISION2 = "@cf/meta/llama-4-scout-17b-16e-instruct";
const IMG_HOSTS = /^https:\/\/((upload|thumb)\.wikimedia\.org|bs\.plantnet\.org|inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org|api\.openverse\.org|live\.staticflickr\.com|farm\d+\.staticflickr\.com|api\.gbif\.org)\//;
const TYP_EN = {"Nadelgehölz":"a conifer (tree or shrub with needles)","Baum":"a tree","Strauch":"a shrub","Kletterpflanze":"a climbing plant","Staude":"a herbaceous perennial","Gras/Farn":"a grass or fern","Zwiebel/Knolle":"a bulb or tuber plant","Kraut/Gemüse":"a herb or vegetable","Beet-/Balkonpflanze":"a bedding or balcony plant","Kübelpflanze":"a container plant","Zimmerpflanze":"a houseplant","Sukkulente":"a succulent","Wasserpflanze":"an aquatic plant","Wildpflanze":"a wild plant"};
function b64(buf) { const b = new Uint8Array(buf); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
function qText(la, typ) {
  return wkQ(la, typ) + (TYP_EN[typ] && !WK_TN[typ] ? `\nNote: ${la} is ${TYP_EN[typ]}.` : "");
}
async function getImg(u) {
  const r = await fetch(u, { headers: { "user-agent": "Pflanzenkenntnisse-Lernseite/1.0 (Gaertner-Ausbildung)" }, cf: { cacheTtl: 86400, cacheEverything: true } });
  if (!r.ok) return null;
  const ct = (r.headers.get("content-type") || "").split(";")[0].trim();
  if (!/^image\/(jpeg|png|webp)$/.test(ct)) return null;
  const buf = await r.arrayBuffer();
  if (buf.byteLength > 1500000) return null;
  return `data:${ct};base64,${b64(buf)}`;
}
async function runAgree(env, model, input) {
  try { return await env.AI.run(model, input); }
  catch (e) {
    if (/agree|licen/i.test(String(e && e.message || e))) { await env.AI.run(model, { prompt: "agree" }); return await env.AI.run(model, input); }
    throw e;
  }
}
async function fast(env, q, img) {
  /* Bild als Teil der Nachricht (das alte Feld «image» lehnt das Modell inzwischen ab) */
  return wkWord(textOf(await runAgree(env, VISION, { messages: [{ role: "user", content: [{ type: "text", text: q }, { type: "image_url", image_url: { url: img } }] }], max_tokens: 6, temperature: 0 })));
}
async function strong(env, q, img) {
  const r = await runAgree(env, VISION2, { messages: [{ role: "user", content: [{ type: "text", text: q + "\nThink carefully about what fills most of the picture, then answer with the one word only." }, { type: "image_url", image_url: { url: img } }] }], max_tokens: 6, temperature: 0 });
  return wkWord(textOf(r));
}
function vote(S, F, lab, wl) {
  const w = {}; const add = (k, n) => { if (k) w[k] = (w[k] || 0) + n; };
  add(S, 1.2); add(F, 1); add(lab, wl);
  let best = S, bw = -1; for (const k in w) if (w[k] > bw) { bw = w[k]; best = k; }
  return best;
}
const isLimit = e => /limit|quota|429|neuron|capacity/i.test(String(e && e.message || e));
/* Ergebnis pro Foto 60 Tage im Cloudflare-Cache merken: Handy und Laptop müssen nicht beide neu prüfen */
const CKEY = u => new Request("https://pk-fotocheck.cache/v4/" + encodeURIComponent(u));
async function cget(u) { try { const r = await caches.default.match(CKEY(u)); return r ? await r.text() : null; } catch (e) { return null; } }
async function cput(u, v) { try { await caches.default.put(CKEY(u), new Response(v, { headers: { "cache-control": "public, max-age=5184000" } })); } catch (e) {} }
async function fotosPruefen(req, env, ctx) {
  let body = {};
  try { body = await req.json(); } catch (e) {}
  const la = String(body.la || "").trim().slice(0, 80), typ = String(body.typ || "");
  const list = Array.isArray(body.u) ? body.u.slice(0, 25).map(String) : [];
  const src = Array.isArray(body.k) ? body.k : [], sure = Array.isArray(body.z) ? body.z : [];
  if (la.length < 3 || !list.length) return Response.json({ k: [] }, { status: 400 });
  const q = qText(la, typ), out = new Array(list.length).fill(null);
  let limit = false, n2 = 0, hit = 0;
  for (let i = 0; i < list.length; i += 5) {
    await Promise.all(list.slice(i, i + 5).map(async (u, j) => {
      const idx = i + j;
      if (!IMG_HOSTS.test(u)) return;
      const c = await cget(u);
      if (c) { out[idx] = c; hit++; return; }
      let img = null; try { img = await getImg(u); } catch (e) {}
      if (!img) return;
      let res = null;
      const lab = ["pflanze", "blatt", "bluete"].includes(src[idx]) ? src[idx] : null;
      /* Blätter aus sicherer Quelle: das schnelle Modell reicht, wenn es zustimmt.
         Blüten und ganze Pflanzen werden oft falsch markiert (Knospen, Triebe, Nahaufnahmen) → immer das starke Modell. */
      let F = null;
      if (sure[idx] && lab === "blatt") {
        try { F = await fast(env, q, img); if (F === "blatt") res = F; } catch (e) { if (isLimit(e)) { limit = true; return; } }
      }
      if (!res) {
        let S = null;
        try { S = await strong(env, q, img); n2++; } catch (e) { if (isLimit(e)) limit = true; }
        /* Widerspricht das starke Modell der Quelle, entscheidet eine zweite Meinung (schnelles Modell) mit:
           Stimmen: starkes Modell 1,2 · schnelles Modell 1 · Quelle 1 (sicher markiert) bzw. 0,5 (nur Dateiname) */
        if (S && lab && S !== lab) {
          if (F === null) { try { F = await fast(env, q, img); } catch (e) { if (isLimit(e)) limit = true; } }
          res = vote(S, F, lab, sure[idx] ? 1 : 0.5);
        } else if (S) res = S;
        else { if (F === null) { try { F = await fast(env, q, img); } catch (e) { if (isLimit(e)) limit = true; } } res = F; }
      }
      if (res) { out[idx] = res; ctx && ctx.waitUntil ? ctx.waitUntil(cput(u, res)) : await cput(u, res); }
    }));
    if (limit && out.every(x => x === null)) break;
  }
  if (limit && out.every(x => x === null)) return new Response("Tageslimit", { status: 429 });
  return Response.json({ k: out, n2, hit }, { headers: { "cache-control": "no-store" } });
}
/* ---- «Stimmt etwas nicht?»: eine Angabe prüfen. Mit Claude-Schlüssel Claude, sonst das stärkste Gratis-Modell mit gründlichem Nachdenken ---- */
function pickObj(t) {
  if (t && typeof t === "object" && !Array.isArray(t)) return t.urteil ? t : null;
  t = String(t || ""); const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
}
async function pruefen(req, env) {
  let b = {}; try { b = await req.json(); } catch (e) {}
  const la = String(b.la || "").trim(), f = String(b.feld || "");
  if (la.length < 3 || la.length > 80 || !/^[\p{L}\d .'’‘"×x()\-]+$/u.test(la) || !Object.prototype.hasOwnProperty.call(CHK_F, f)) return new Response("Ungültig", { status: 400 });
  const st = b.steck && typeof b.steck === "object" && !Array.isArray(b.steck) ? b.steck : {}, p = { la };
  for (const k of Object.keys(CHK_F)) {
    if (k === "la") continue; const v = st[k];
    if (typeof v === "string") p[k] = v.slice(0, 300);
    else if (Array.isArray(v)) p[k] = v.slice(0, 12).map(x => typeof x === "number" ? x : String(x).slice(0, 60));
  }
  const hint = String(b.hinweis || "").replace(/[\u0000-\u001f]+/g, " ").slice(0, 300);
  try {
    const facts = await aiFacts(la).catch(() => null);
    const prompt = CHK_PROMPT(p, f, hint, facts);
    let o = null;
    if (env.ANTHROPIC_API_KEY) { try { o = chkNorm(await askClaude(env, prompt), f, p, facts); } catch (e) { o = null; } }
    let last = null;
    if (!o) for (const m of FREE_MODELS.slice(0, 2)) {
      try {
        const r = m.includes("gpt-oss")
          ? await env.AI.run(m, { input: prompt, reasoning: { effort: "high" } })
          : await env.AI.run(m, { messages: [{ role: "user", content: prompt }], max_tokens: 700, temperature: 0.1 });
        o = chkNorm(pickObj(textOf(r)), f, p, facts); if (o) break;
      } catch (e) { last = e; }
    }
    if (!o && last) throw last;
    return Response.json(o || { urteil: "unsicher", vorschlag: null, has: false, grund: "" }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    const m = String(e && e.message || e);
    return new Response(m.slice(0, 200), { status: /limit|quota|429|neuron/i.test(m) ? 429 : 502 });
  }
}
/* ---- Karteikarten: unter 2–3 geprüften Fotos das beste für eine gedruckte Lernkarte wählen.
   Jedes Foto bekommt vom Bildmodell eine Note 1–9; das Ergebnis wird 60 Tage gemerkt (für alle Geräte). ---- */
const KK_ORG = { pflanze: "the whole plant (habit)", blatt: "the leaves", bluete: "the flowers" };
const PKEY = (k, u) => new Request("https://pk-fotowahl.cache/v1/" + k + "/" + encodeURIComponent(u));
async function pget(k, u) { try { const r = await caches.default.match(PKEY(k, u)); if (!r) return null; const n = +(await r.text()); return n >= 1 && n <= 9 ? n : null; } catch (e) { return null; } }
async function pput(k, u, v) { try { await caches.default.put(PKEY(k, u), new Response(String(v), { headers: { "cache-control": "public, max-age=5184000" } })); } catch (e) {} }
async function rate(env, la, k, img) {
  const q = `This photo will be printed on a learning flashcard to show ${KK_ORG[k]} of the plant ${la}. Rate from 1 to 9 how well it serves: it really shows ${KK_ORG[k]} clearly and typically, is sharp and well lit, the subject fills the picture, little clutter, no text, no people. Answer with one digit only.`;
  const msg = [{ role: "user", content: [{ type: "text", text: q }, { type: "image_url", image_url: { url: img } }] }];
  let t;
  try { t = textOf(await runAgree(env, VISION, { messages: msg, max_tokens: 4, temperature: 0 })); }
  catch (e) { if (isLimit(e)) throw e; t = textOf(await runAgree(env, VISION2, { messages: msg, max_tokens: 4, temperature: 0 })); }
  const m = /[1-9]/.exec(String(t)); return m ? +m[0] : null;
}
async function fotosWaehlen(req, env, ctx) {
  let body = {}; try { body = await req.json(); } catch (e) {}
  const la = String(body.la || "").trim().slice(0, 80);
  const items = Array.isArray(body.items) ? body.items.slice(0, 3) : [];
  if (la.length < 3 || !items.length) return Response.json({ b: [] }, { status: 400 });
  let limit = false, rated = 0; const S = [], diag = { noimg: 0, nonum: 0, err: "" };
  const b = await Promise.all(items.map(async (it, ii) => {
    const k = it && Object.prototype.hasOwnProperty.call(KK_ORG, it.k) ? it.k : null;
    const us = Array.isArray(it && it.u) ? it.u.slice(0, 3).map(String) : [];
    if (!k || us.length < 2) return 0;
    const sc = await Promise.all(us.map(async u => {
      if (!IMG_HOSTS.test(u)) return 0;
      const c = await pget(k, u); if (c != null) { rated++; return c; }
      let img = null; try { img = await getImg(u); } catch (e) {}
      if (!img) { diag.noimg++; return 0; }
      try { const v = await rate(env, la, k, img); if (v == null) diag.nonum++; if (v != null) { rated++; ctx && ctx.waitUntil ? ctx.waitUntil(pput(k, u, v)) : await pput(k, u, v); return v; } }
      catch (e) { if (isLimit(e)) limit = true; diag.err = diag.err || String(e && e.message || e).slice(0, 120); }
      return 0;
    }));
    S[ii] = sc; let best = 0; sc.forEach((v, i) => { if (v > sc[best]) best = i; }); return best;
  }));
  if (limit && !rated) return new Response("Tageslimit", { status: 429 });
  return Response.json({ b, s: S, d: diag }, { headers: { "cache-control": "no-store" } });
}
/* VORÜBERGEHEND: Test verschiedener Bildmodelle (wird nach dem Vergleich wieder entfernt) */
const TEST_M = { l32: "@cf/meta/llama-3.2-11b-vision-instruct", scout: VISION2, mistral: "@cf/mistralai/mistral-small-3.1-24b-instruct", qwen: "@cf/qwen/qwen3.8-27b", clef: "@cf/cloudflare/clef", clefflash: "@cf/cloudflare/clef-flash", kimi: "@cf/moonshotai/kimi-k2.6", deepseek: "@cf/deepseek-ai/deepseek-v4.1-flash-1017", inkling: "@cf/inkling/inkling-2-small", moon: "@cf/moondream/moondream3.1-9B-A2B" };
async function fotoTest(req, env) {
  let b = {}; try { b = await req.json(); } catch (e) {}
  const u = String(b.u || ""), la = String(b.la || "").slice(0, 80), typ = String(b.typ || ""), key = String(b.m || ""), fmt = String(b.f || "");
  const model = b.id ? String(b.id) : TEST_M[key];
  if (!model || !IMG_HOSTS.test(u)) return Response.json({ err: "bad" }, { status: 400 });
  const img = await getImg(u).catch(() => null); if (!img) return Response.json({ err: "noimg" });
  const q = b.q ? String(b.q).slice(0, 4000) : qText(la, typ);
  const t0 = Date.now(); let input;
  if (key.startsWith("clef") || fmt === "clef") {
    const raw = img.split(",")[1];
    const im = fmt === "bytes" ? [...Uint8Array.from(atob(raw), c => c.charCodeAt(0))] : fmt === "b64" ? raw : img;
    input = { model: key === "clefflash" ? "clef-flash" : "clef", images: [im], state: b.state || ("Photo from a plant picture collection. It should show the plant " + la + (typ ? " (" + typ + ")" : "") + "."),
      questions: b.questions || { organ: { type: "choice", instructions: "What does this photo MAINLY show? The main subject that is in focus and fills most of the picture.", criteria: { pflanze: "the whole plant or most of it seen from some distance (whole tree, shrub, clump, rosette, plant in pot or bed)", blatt: "close-up of leaves, needles, fronds or a leafy twig, open flowers are not the main subject", bluete: "close-up of open flowers, flower heads, flower clusters, catkins or grass plumes", anderes: "fruit, berries, seeds, mature cones, bark, roots, bulbs, closed buds only, drawing, herbarium, text, people, landscape, blurry, or no plant" } } } };
  } else {
    input = { messages: [{ role: "user", content: [{ type: "text", text: q }, { type: "image_url", image_url: { url: img } }] }], max_tokens: b.max || 300, temperature: 0 };
    if (b.re) input.reasoning_effort = b.re;
  }
  try { const r = await runAgree(env, model, input); return Response.json({ ms: Date.now() - t0, txt: typeof r === "object" && !r.answers ? textOf(r) : null, raw: JSON.stringify(r).slice(0, 1500) }); }
  catch (e) { return Response.json({ ms: Date.now() - t0, err: String(e && e.message || e).slice(0, 400) }); }
}
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) {
      const o = req.headers.get("origin");
      if ((o && o !== url.origin) || req.headers.get("sec-fetch-site") === "cross-site") return new Response("Nicht erlaubt", { status: 403 });
    }
    if (url.pathname === "/api/fotos-pruefen" && req.method === "POST") return fotosPruefen(req, env, ctx);
    if (url.pathname === "/api/pruefen" && req.method === "POST") return pruefen(req, env);
    if (url.pathname === "/api/fotos-waehlen" && req.method === "POST") return fotosWaehlen(req, env, ctx);
    if (url.pathname === "/api/foto-test" && req.method === "POST") return fotoTest(req, env);
    if (url.pathname !== "/api/angaben") return env.ASSETS.fetch(req);
    if (req.method !== "POST") return new Response("Nur POST", { status: 405 });
    let la = "";
    try { la = String((await req.json()).la || "").trim(); } catch (e) {}
    if (la.length < 3 || la.length > 80 || !/^[\p{L} .'’×x()\-]+$/u.test(la)) return Response.json({ unbekannt: true }, { status: 400 });
    try {
      /* Name zuerst bei GBIF prüfen: unbekannter Name → nichts erfinden */
      const facts = await aiFacts(la).catch(() => null);
      if (facts && facts.none) return Response.json({ unbekannt: true }, { headers: { "cache-control": "no-store" } });
      const prompt = AI_PROMPT(la, facts);
      let o = null;
      if (env.ANTHROPIC_API_KEY) { try { o = aiNorm(await askClaude(env, prompt), la, facts); } catch (e) { o = null; } }
      if (!o) o = await askFree(env, prompt, la, facts);
      return Response.json(o || { unbekannt: true }, { headers: { "cache-control": "no-store" } });
    } catch (e) {
      const m = String(e && e.message || e);
      return new Response(m.slice(0, 200), { status: /limit|quota|429|neuron/i.test(m) ? 429 : 502 });
    }
  }
};
'''
open("worker.js", "w", encoding="utf-8").write(worker)
open("wrangler.jsonc", "w", encoding="utf-8").write(json.dumps({
    "name": name, "main": "worker.js", "compatibility_date": "2025-09-01",
    "assets": {"directory": ".", "binding": "ASSETS", "run_worker_first": ["/api/*"]},
    "ai": {"binding": "AI"}}, indent=2) + "\n")
open(".assetsignore", "w").write("werkzeug\nworker.js\nwrangler.jsonc\n.git\n.gitignore\nLIESMICH.txt\n.assetsignore\n")
# öffentliche Seite: Endpunkt bekannt machen
s2 = s if 'window.PK_API="/api/angaben"' in s else s.replace("<script>", '<script>window.PK_API="/api/angaben";</script><script>', 1)
open("index.html", "w", encoding="utf-8").write(s2)
print("worker ok", name)
