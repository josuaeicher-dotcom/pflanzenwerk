"""Baut worker.js, wrangler.jsonc und .assetsignore für «Angaben automatisch ausfüllen» (Cloudflare Workers AI, Gratis-Kontingent).
Aufruf: python3 werkzeug/ai_worker.py <worker-name>   (im Repo-Ordner, nach dem Bauen von index.html)"""
import json, re, sys, os
name = sys.argv[1]
s = open("index.html", encoding="utf-8").read()
def grab(pat):
    m = re.search(pat, s, re.S); assert m, pat; return m.group(0)
consts = "\n".join([grab(r"const TYPEN=\[[^\]]*\];"), grab(r"const FLOR_T=\[[^\]]*\];"), grab(r"const VERW=\[[^\]]*\];"),
                    grab(r"const COL=\{.*?\};")])
def base_of(html):
    i = html.index("const BASE=")
    d, _ = json.JSONDecoder().raw_decode(html[i + len("const BASE="):])
    return d
def kurz(la):
    la = re.sub(r"\s*['‘’\"].*$", "", la)
    la = re.sub(r"\s+(var\.|subsp\.|ssp\.|f\.)\s.*$", "", la)
    return la.strip()
def liste(eigen, andere):
    """Alle Pflanzen beider Seiten (wie die Seite sie nachschlägt): zuerst die gemeinsamen, dann abwechselnd."""
    def norm(L):
        out, seen = [], set()
        for p in L:
            la = kurz(str(p.get("la") or ""))
            if len(la) >= 3 and la not in seen:
                seen.add(la); out.append({"la": la, "typ": str(p.get("typ") or "")})
        return out
    A, B = norm(eigen), norm(andere)
    nb = {p["la"] for p in B}; na = {p["la"] for p in A}
    gem = [p for p in A if p["la"] in nb]
    ra = [p for p in A if p["la"] not in nb]; rb = [p for p in B if p["la"] not in na]
    mix = []
    for i in range(max(len(ra), len(rb))):
        if i < len(ra): mix.append(ra[i])
        if i < len(rb): mix.append(rb[i])
    return gem + mix
LISTE = liste(base_of(s), base_of(open(sys.argv[2], encoding="utf-8").read())) if len(sys.argv) > 2 else []
lookup = grab(r"const fold=[^\n]*\n") + grab(r"const WK_KEY=[^\n]*\n") + grab(r"const WK_KINDS=[^\n]*\n") + r'''
/* Nachschlagen auf dem Server (Nachtschicht): gleicher Code wie auf der Seite, nur Anfragen mit User-Agent und Text ohne DOM */
const UA = "Pflanzenkenntnisse-Lernseite/1.0 (https://josua-eicher.pflanzenwerk.workers.dev)";
async function wkJson(u) { const r = await fetch(u, { headers: { "user-agent": UA, "api-user-agent": UA } }); if (!r.ok) throw new Error(r.status); return r.json(); }
const wkStrip = h => String(h || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0*39;|&apos;/g, "'").replace(/\s+/g, " ").trim().slice(0, 80);
''' + grab(r"/\*WK-LOOKUP\*/.*?/\*/WK-LOOKUP\*/") + "\nconst LISTE = " + json.dumps(LISTE, ensure_ascii=False) + ";\n"
prompt = grab(r"/\*AI-SHARED\*/.*?/\*/AI-SHARED\*/") + "\n" + grab(r"const WK_VQ=la=>`.*?`;") + "\n" + grab(r"const WK_TN=\{.*?\};") + "\n" + grab(r"const wkQ=\(la,typ\)=>[^\n]*;") + "\n" + grab(r"const wkWord=t=>\{.*?\};") + "\n" + grab(r"/\*CHK-SHARED\*/.*?/\*/CHK-SHARED\*/")
worker = 'import { DurableObject } from "cloudflare:workers";\n' + consts + "\n" + prompt + "\n" + lookup + r'''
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
/* ---- Fotos prüfen: was zeigt ein Foto? Eine Jury aus Gratis-KIs von Cloudflare (im Vergleich mit 54 von Hand beurteilten Fotos die beste Kombination):
   1) Clef (Entscheidungs-KI) gibt für Ganze Pflanze / Blatt / Blüte / anderes eine Wahrscheinlichkeit und eine Qualitätsnote.
   2) Ist Clef unsicher (unter 30 %), schaut Llama 4 Scout das Foto an. Sind sich die zwei nicht einig, entscheidet Qwen 3.8 mit (Mehrheit). ---- */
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
   Jedes Foto bekommt von Clef eine Note; das Foto-Gedächtnis merkt sie für alle Seiten und Geräte. ---- */
const KK_ORG = { pflanze: "the whole plant (habit)", blatt: "the leaves", bluete: "the flowers" };
async function rate(env, la, k, img) {
  const r = await env.AI.run(CLEF, { model: "clef", images: [img], state: "Photo for a printed learning flashcard. It should show " + KK_ORG[k] + " of the plant " + la + ".",
    questions: { fit: { type: "score", instructions: "How well does this photo serve on a printed learning flashcard to show " + KK_ORG[k] + " of " + la + ": it really shows this plant part clearly and typically, sharp, well lit, the subject fills the picture, little clutter, no text, no people?", criteria: ["unusable", "poor", "fair", "good", "excellent"] } } });
  const f = r && r.answers && r.answers.fit; return f && typeof f.score === "number" ? Math.round(f.score * 100) / 100 : null;
}
/* ---- Foto-Gedächtnis (Durable Object mit SQLite): jedes Foto nur einmal prüfen – für alle Seiten, Geräte und Leute.
   Neue Fotos prüft die Cloudflare-Jury; ist deren Tageskontingent leer, Groq (gleiches Qwen-Modell wie in der Jury);
   sonst kommen sie in die Warteschlange für die Nachtschicht. ---- */
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions", GROQ_MODEL = "qwen/qwen3.8-27b", URTEIL_V = 5;
const istTagesLimit = e => /4006|daily|neuron/i.test(String(e && e.message || e));
const istKurzLimit = e => /\b429\b|capacity|3040|rate.?limit|too many requests/i.test(String(e && e.message || e));
async function groqJudge(env, la, typ, img) {
  const body = { model: GROQ_MODEL, messages: [{ role: "user", content: [{ type: "text", text: qText(la, typ) }, { type: "image_url", image_url: { url: img } }] }], temperature: 0, max_completion_tokens: 20, reasoning_effort: "none", reasoning_format: "hidden" };
  const send = b => fetch(GROQ_URL, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + env.GROQ_API_KEY }, body: JSON.stringify(b) });
  let r = await send(body);
  if (r.status === 400) {
    const t = await r.text();
    if (!/reasoning/i.test(t)) throw new Error("Groq 400 " + t.slice(0, 120));
    const { reasoning_effort, reasoning_format, ...rest } = body; r = await send(rest);
  }
  if (r.status === 429) {
    const t = await r.text(); let ms = Math.max(60e3, (+r.headers.get("retry-after") || 0) * 1000);
    if (/per day|\bTPD\b|\bRPD\b/i.test(t)) ms = Math.max(ms, 36e5);
    throw Object.assign(new Error("Groq 429"), { pauseMs: Math.min(ms, 216e5) });
  }
  if (r.status === 401 || r.status === 403) throw Object.assign(new Error("Groq " + r.status), { pauseMs: 36e5 });
  if (r.status === 404 || r.status === 410) throw Object.assign(new Error("Groq " + r.status), { pauseMs: 216e5 }); // Modell weg: 6 Std.
  if (!r.ok) throw new Error("Groq " + r.status);
  const j = await r.json(), c = j && j.choices && j.choices[0] && j.choices[0].message;
  return wkWord(String(c && c.content || "").replace(/<think>[\s\S]*?<\/think>/gi, " "));
}
export class FotoGedaechtnis extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql; this.laufend = new Map(); this.MAX_OFFEN = 3000; this.MAX_NEU_TAG = 2000;
    for (const q of ["CREATE TABLE IF NOT EXISTS foto(u TEXT PRIMARY KEY, k TEXT, q REAL, von TEXT, v INTEGER, t INTEGER)",
      "CREATE TABLE IF NOT EXISTS offen(u TEXT PRIMARY KEY, la TEXT, typ TEXT, prio INTEGER, n INTEGER DEFAULT 0, t INTEGER)",
      "CREATE INDEX IF NOT EXISTS offen_prio ON offen(prio, t)",
      "CREATE TABLE IF NOT EXISTS pflanze(la TEXT PRIMARY KEY, n INTEGER DEFAULT 0, fertig INTEGER DEFAULT 0, t INTEGER, vt INTEGER)",
      "CREATE TABLE IF NOT EXISTS wahl(k TEXT, u TEXT, s REAL, t INTEGER, PRIMARY KEY(k, u))",
      "CREATE TABLE IF NOT EXISTS stand(name TEXT PRIMARY KEY, wert TEXT)"]) this.sql.exec(q);
  }
  jetzt() { return Date.now(); }
  heute() { return new Date(this.jetzt()).toISOString().slice(0, 10); }
  wert(name) { const r = this.sql.exec("SELECT wert FROM stand WHERE name=?", name).toArray(); return r.length ? r[0].wert : null; }
  setze(name, v) { this.sql.exec("INSERT INTO stand(name, wert) VALUES(?, ?) ON CONFLICT(name) DO UPDATE SET wert=excluded.wert", name, String(v)); }
  zaehler() { let z = null; try { z = JSON.parse(this.wert("heute") || "null"); } catch (e) {} return z && z.d === this.heute() ? z : { d: this.heute(), cf: 0, groq: 0, nacht: 0, neuOffen: 0 }; }
  zaehle(k, n = 1) { const z = this.zaehler(); z[k] = (z[k] || 0) + n; this.setze("heute", JSON.stringify(z)); }
  cfZu() { return this.wert("cf_leer") === this.heute() || +(this.wert("cf_pause") || 0) > this.jetzt(); }
  groqZu() { return !this.env.GROQ_API_KEY || +(this.wert("groq_pause") || 0) > this.jetzt(); }
  lies(urls) {
    const m = new Map();
    for (let i = 0; i < urls.length; i += 90) {
      const part = urls.slice(i, i + 90);
      if (part.length) for (const r of this.sql.exec(`SELECT u, k, q FROM foto WHERE u IN (${part.map(() => "?").join(",")})`, ...part)) m.set(r.u, r);
    }
    return m;
  }
  merke(u, r) {
    this.sql.exec("INSERT INTO foto(u, k, q, von, v, t) VALUES(?, ?, ?, ?, ?, ?) ON CONFLICT(u) DO UPDATE SET k=excluded.k, q=excluded.q, von=excluded.von, v=excluded.v, t=excluded.t",
      u, r.k || null, r.q == null ? null : r.q, r.von, URTEIL_V, this.jetzt());
    const weg = this.sql.exec("DELETE FROM offen WHERE u=? RETURNING u", u).toArray().length;
    if (weg && this.nOffen != null) this.nOffen -= weg;
  }
  vormerken(u, la, typ, prio) {
    const da = this.sql.exec("SELECT prio FROM offen WHERE u=?", u).toArray();
    if (da.length) { if (prio < da[0].prio) this.sql.exec("UPDATE offen SET prio=?, la=?, typ=? WHERE u=?", prio, la, typ, u); return true; }
    if (this.anzahlOffen() >= this.MAX_OFFEN) return false;
    if (prio === 0) { if (this.zaehler().neuOffen >= this.MAX_NEU_TAG) return false; this.zaehle("neuOffen"); }
    this.sql.exec("INSERT INTO offen(u, la, typ, prio, n, t) VALUES(?, ?, ?, ?, 0, ?)", u, la, typ, prio, this.jetzt());
    this.nOffen++;
    return true;
  }
  /* Ein Foto beurteilen: Cloudflare-Jury, sonst Groq; null = kein Kontingent frei */
  async urteil(la, typ, img) {
    if (!this.cfZu()) {
      try { const r = await judge(this.env, la, typ, img); this.zaehle("cf"); return { k: r.k || null, q: r.q, von: "cf", n: r.n }; }
      catch (e) { if (istTagesLimit(e)) this.setze("cf_leer", this.heute()); else if (istKurzLimit(e)) this.setze("cf_pause", this.jetzt() + 5 * 60e3); else throw e; }
    }
    if (!this.groqZu()) {
      try { const k = await groqJudge(this.env, la, typ, img); this.zaehle("groq"); return { k: k || null, q: null, von: "groq", n: 1 }; }
      catch (e) { if (e && e.pauseMs) this.setze("groq_pause", this.jetzt() + e.pauseMs); else throw e; }
    }
    return null;
  }
  /* gleiche URL gleichzeitig nur einmal prüfen */
  async beurteile(u, la, typ, prio) {
    if (this.laufend.has(u)) return this.laufend.get(u);
    const p = (async () => {
      let img = null; try { img = await getImg(u); } catch (e) {}
      if (!img) return { fehlt: true };
      let r; try { r = await this.urteil(la, typ, img); } catch (e) { return { fehler: true }; }
      if (!r) return { offen: this.vormerken(u, la, typ, prio) };
      this.merke(u, r); return r;
    })();
    this.laufend.set(u, p);
    try { return await p; } finally { this.laufend.delete(u); }
  }
  async pruefen(b) {
    const la = String(b && b.la || "").trim().slice(0, 80), typ = String(b && b.typ || "").slice(0, 40);
    const list = Array.isArray(b && b.u) ? b.u.slice(0, 12).map(String) : [];
    const k = new Array(list.length).fill(null), q = new Array(list.length).fill(null);
    if (la.length < 3 || !list.length) return { k, q, n2: 0, hit: 0, offen: 0 };
    const gut = [...new Set(list.filter(u => IMG_HOSTS.test(u)))], mem = this.lies(gut), res = new Map();
    let hit = 0, n2 = 0, offen = 0;
    const neu = gut.filter(u => !mem.has(u));
    for (let i = 0; i < neu.length; i += 5) await Promise.all(neu.slice(i, i + 5).map(async u => { const r = await this.beurteile(u, la, typ, 0); res.set(u, r); if (r && r.n) n2 += r.n - 1; }));
    list.forEach((u, i) => {
      if (!IMG_HOSTS.test(u)) return;
      const m = mem.get(u); if (m) { k[i] = m.k; q[i] = m.q; hit++; return; }
      const r = res.get(u); if (!r) return;
      if (r.offen) { offen++; return; }
      if (r.von) { k[i] = r.k || null; q[i] = r.q == null ? null : r.q; }
    });
    return { k, q, n2, hit, offen };
  }
  async holen(urls) {
    const list = Array.isArray(urls) ? urls.slice(0, 40).map(String) : [], m = this.lies(list);
    return { k: list.map(u => m.has(u) ? m.get(u).k : null), q: list.map(u => m.has(u) ? m.get(u).q : null) };
  }
  /* Karteikarten: unter 2–3 Fotos das beste wählen (Clef-Note), Noten gemerkt */
  async waehlen(b) {
    const la = String(b && b.la || "").trim().slice(0, 80), items = Array.isArray(b && b.items) ? b.items.slice(0, 3) : [];
    if (la.length < 3 || !items.length) return { b: [], s: [] };
    let limit = false, rated = 0; const S = [];
    const best = await Promise.all(items.map(async (it, ii) => {
      const k = it && Object.prototype.hasOwnProperty.call(KK_ORG, it.k) ? it.k : null;
      const us = Array.isArray(it && it.u) ? it.u.slice(0, 3).map(String) : [];
      if (!k || us.length < 2) { S[ii] = []; return 0; }
      const sc = await Promise.all(us.map(async u => {
        if (!IMG_HOSTS.test(u)) return 0;
        const m = this.sql.exec("SELECT s FROM wahl WHERE k=? AND u=?", k, u).toArray();
        if (m.length) { rated++; return m[0].s; }
        if (this.cfZu()) { limit = true; return 0; }
        let img = null; try { img = await getImg(u); } catch (e) {}
        if (!img) return 0;
        try {
          const v = await rate(this.env, la, k, img);
          if (v != null) { rated++; this.sql.exec("INSERT OR REPLACE INTO wahl(k, u, s, t) VALUES(?, ?, ?, ?)", k, u, v, this.jetzt()); this.zaehle("cf"); return v; }
        } catch (e) {
          if (istTagesLimit(e)) { this.setze("cf_leer", this.heute()); limit = true; }
          else if (istKurzLimit(e)) { this.setze("cf_pause", this.jetzt() + 5 * 60e3); limit = true; }
        }
        return 0;
      }));
      S[ii] = sc; let bi = 0; sc.forEach((v, i) => { if (v > sc[bi]) bi = i; }); return bi;
    }));
    if (limit && !rated) return { limit: true };
    return { b: best, s: S };
  }
  /* Gratis-Grenze: 5 Mio. gelesene Zeilen pro Tag, und COUNT(*) liest jede Zeile. Darum nur einmal zählen und dann mitführen. */
  anzahlOffen() { if (this.nOffen == null) this.nOffen = this.sql.exec("SELECT COUNT(*) AS n FROM offen").one().n; return this.nOffen; }
  /* Versuch zählen (nach 3 Fehlversuchen 7 Tage Pause) */
  versuch(la) {
    const now = this.jetzt();
    this.sql.exec("INSERT INTO pflanze(la, n, fertig, t, vt) VALUES(?, 1, 0, 0, ?) ON CONFLICT(la) DO UPDATE SET n=CASE WHEN vt < ? THEN 1 ELSE n+1 END, vt=excluded.vt", la, now, now - 7 * 864e5);
  }
  /* Was soll der Cron jetzt tun? Vorrang: prüfen (wenn genug offen) > neue Pflanze suchen > Rest prüfen > alte Pflanze wieder prüfen (nach 30 Tagen) */
  async arbeit(nacht) {
    const now = this.jetzt(), frei = !this.cfZu() || !this.groqZu(), offen = this.anzahlOffen();
    if (nacht && frei && offen >= 8) return { art: "pruefen" };
    const P = new Map(this.sql.exec("SELECT la, n, fertig, t, vt FROM pflanze").toArray().map(r => [r.la, r]));
    const geht = r => r.n < 3 || r.vt < now - 7 * 864e5;
    if (offen < this.MAX_OFFEN) {
      const neu = LISTE.find(p => { const r = P.get(p.la); return !r || (!r.fertig && geht(r)); });
      if (neu) { this.versuch(neu.la); return { art: "suchen", la: neu.la, typ: neu.typ, wieder: false }; }
    }
    if (!nacht || !frei) return { art: "ruhe" };
    if (offen > 0) return { art: "pruefen" };
    const alt = this.sql.exec("SELECT la, n, vt FROM pflanze WHERE fertig=1 AND t < ? ORDER BY t", now - 30 * 864e5).toArray().find(geht);
    if (!alt) return { art: "ruhe" };
    const p = LISTE.find(x => x.la === alt.la) || { la: alt.la, typ: "" };
    this.versuch(p.la);
    return { art: "suchen", la: p.la, typ: p.typ, wieder: true };
  }
  /* Kandidaten einer nachgeschlagenen Pflanze vormerken (neu: nur unbekannte, Vorrang 1; wieder: alle, Vorrang 2) */
  async vormerkenPflanze(la, typ, cand, wieder) {
    la = String(la || "").slice(0, 80); typ = String(typ || "").slice(0, 40);
    const us = [...new Set((Array.isArray(cand) ? cand : []).map(x => String(x && x.u || "")).filter(u => IMG_HOSTS.test(u)))];
    const mem = wieder ? new Map() : this.lies(us);
    let neu = 0;
    for (const u of us) if (!mem.has(u) && this.vormerken(u, la, typ, wieder ? 2 : 1)) neu++;
    const now = this.jetzt();
    this.sql.exec("INSERT INTO pflanze(la, n, fertig, t, vt) VALUES(?, 0, 1, ?, ?) ON CONFLICT(la) DO UPDATE SET n=0, fertig=1, t=excluded.t, vt=excluded.vt", la, now, now);
    return { neu };
  }
  /* Nacht: bis 4 Fotos aus der Warteschlange prüfen; Bild 3-mal nicht ladbar oder Fehler → «unklar» */
  async schicht() {
    if (this.cfZu() && this.groqZu()) return { geprueft: 0, offen: this.anzahlOffen(), ruhe: true };
    const rows = this.sql.exec("SELECT u, la, typ, n FROM offen ORDER BY prio, t LIMIT 4").toArray();
    let geprueft = 0;
    await Promise.all(rows.map(async r => {
      if (this.laufend.has(r.u)) return;
      const p = (async () => {
        const fehl = () => { if (r.n + 1 >= 3) this.merke(r.u, { k: null, q: null, von: "unklar" }); else this.sql.exec("UPDATE offen SET n=n+1 WHERE u=?", r.u); };
        let img = null; try { img = await getImg(r.u); } catch (e) {}
        if (!img) { fehl(); return null; }
        let x = null; try { x = await this.urteil(r.la, r.typ, img); } catch (e) { fehl(); return null; }
        if (x) { this.merke(r.u, x); geprueft++; this.zaehle("nacht"); }
        return x;
      })();
      this.laufend.set(r.u, p);
      try { await p; } finally { this.laufend.delete(r.u); }
    }));
    return { geprueft, offen: this.anzahlOffen() };
  }
  async stand() {
    /* öffentlich erreichbar: die teuren Zählungen höchstens jede Minute und 50-mal pro Tag (Gratis-Grenze), sonst die letzten Zahlen */
    const now = this.jetzt();
    let t = this.standZuletzt;
    if (!t || (now - t.zeit >= 60e3 && !(this.zaehler().stand >= 50))) {
      this.zaehle("stand");
      const c = q => this.sql.exec(q).one().n, f = this.sql.exec("SELECT COUNT(k) AS a, COUNT(*) AS b FROM foto").one();
      /* fertig = nachgeschlagen; wartend = davon Pflanzen, deren Fotos noch auf die KI warten */
      t = this.standZuletzt = { zeit: now, fotos: f.a, unklar: f.b - f.a, fertig: c("SELECT COUNT(*) AS n FROM pflanze WHERE fertig=1"),
        wartend: c("SELECT COUNT(*) AS n FROM pflanze WHERE fertig=1 AND la IN (SELECT la FROM offen)") };
    }
    return { zeit: t.zeit, fotos: t.fotos, unklar: t.unklar, offen: this.anzahlOffen(),
      pflanzen: { fertig: t.fertig, wartend: t.wartend, total: typeof LISTE === "undefined" ? 0 : LISTE.length },
      heute: this.zaehler(), cfLeer: this.wert("cf_leer") === this.heute(), cfPause: +(this.wert("cf_pause") || 0), groqPause: +(this.wert("groq_pause") || 0), groqSchluessel: !!this.env.GROQ_API_KEY };
  }
}
/* Stand-Seite für den Browser: dieselben Zahlen wie das JSON, im Look der Lernseite, ohne Skript.
   Herzstück ist die Anzuchtplatte: ein Topf pro Pflanze (Erde = noch nicht dran, Keimling = Fotos warten, Pflanze = fertig geprüft). */
const STAND_CSS = `:root{--bg:#edf2ee;--ink:#15271e;--mute:#52625a;--line:#cfd9d2;--accent:#2a6849;--part:#7a5a00;--warn:#9d3f1b;--schale:#1f2a24;--erde:#5b4636;--spross:#93d9ad;--display:"Newsreader",Georgia,"Times New Roman",serif;--body:"Figtree",system-ui,-apple-system,"Segoe UI",sans-serif}
@media (prefers-color-scheme:dark){:root{--bg:#111b15;--ink:#e5eee7;--mute:#9bafa2;--line:#2b3f33;--accent:#7ccfa2;--part:#e9c46a;--warn:#f1a47f}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:400 1rem/1.55 var(--body)}
main{max-width:38rem;margin:0 auto;padding:20px max(18px,env(safe-area-inset-right)) 56px max(18px,env(safe-area-inset-left))}
a{color:var(--accent);text-underline-offset:3px}a:focus-visible{outline:3px solid var(--accent);outline-offset:3px;border-radius:2px}
h1{font:500 2.5rem/1.05 var(--display);margin:22px 0 10px;letter-spacing:-.01em}
.intro{color:var(--mute);margin:0 0 32px}
.satz{font:500 1.65rem/1.2 var(--display);margin:0;text-wrap:balance}.unter{color:var(--mute);margin:6px 0 0}
.schale{display:grid;grid-template-columns:repeat(24,1fr);gap:2px;margin-top:16px;padding:8px;background:var(--schale);border-radius:10px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.07)}
.schale i,.legende i{aspect-ratio:1;border-radius:2px;background:var(--erde)}
.schale b{aspect-ratio:1;border-radius:2px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.09)}.schale .d{display:none}
.schale .w,.legende .w{background:radial-gradient(circle,var(--spross) 0 24%,transparent 29%),var(--erde)}
.schale .f,.legende .f{background:radial-gradient(circle,var(--spross) 0 55%,transparent 60%),var(--erde)}
.legende{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px 20px;font-size:.92rem}
.legende li{display:flex;align-items:center;gap:8px}.legende i{display:block;width:18px;border-radius:4px;box-shadow:0 0 0 2px var(--schale)}
h2{font:500 1.35rem/1.2 var(--display);margin:40px 0 8px}
dl{margin:0}dl div{display:flex;align-items:baseline;gap:8px;padding:5px 0}dd{margin:0;font-weight:600;font-variant-numeric:tabular-nums}
.werte dt{flex:1;display:flex;align-items:baseline;gap:8px;min-width:0}
.werte dt::after{content:"";flex:1;border-bottom:2px dotted var(--line);transform:translateY(-.3em)}
.ki div{display:grid;gap:4px;padding:8px 0}.ki dt small{display:block;color:var(--mute);font-size:.85rem}
.ki dd{display:flex;align-items:flex-start;gap:8px}.ki dd::before{content:"";width:10px;height:10px;border-radius:50%;flex:none;margin-top:.45em}
.an::before{background:var(--accent)}.pause::before{background:var(--part)}.aus::before{background:var(--warn)}.leer::before{box-shadow:inset 0 0 0 2px var(--mute)}
.plan{list-style:none;margin:0;padding:0}.plan li{display:grid;grid-template-columns:7.2rem 1fr;gap:2px 14px;padding:6px 0}
.zeit{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.jetzt{grid-column:2;display:flex;align-items:center;gap:6px;color:var(--accent);font-weight:600;font-size:.9rem}
.jetzt::before{content:"";width:8px;height:8px;border-radius:50%;background:currentColor}
.klein{color:var(--mute);font-size:.92rem;margin:10px 0 0}.stand{margin:44px 0 0;color:var(--mute);font-size:.92rem}.stand a{white-space:nowrap}
@media (min-width:560px){h1{font-size:2.9rem}.schale{grid-template-columns:repeat(36,1fr);gap:3px;padding:10px}.schale .m{display:none}.schale .d{display:block}
.ki div{grid-template-columns:1fr auto;gap:16px;align-items:start}.ki dd{max-width:20rem}}`;
const STAND_KOPF = { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", vary: "accept", "x-content-type-options": "nosniff",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" };
function standSeite(s, jetzt) {
  s = s || {};
  const z = x => Number.isFinite(+x) ? Math.max(0, Math.floor(+x)) : 0, nf = n => n.toLocaleString("de-CH"), ein = (n, a, b) => n === 1 ? a : b;
  const P = s.pflanzen || {}, H = s.heute || {}, D = 36e5, d0 = jetzt - jetzt % (24 * D), h = new Date(jetzt).getUTCHours();
  const fmt = o => ms => new Intl.DateTimeFormat("de-CH", { timeZone: "Europe/Zurich", ...o }).format(ms);
  const U = "\u00a0Uhr", uhr = fmt({ hour: "2-digit", minute: "2-digit" }), tag = fmt({ weekday: "long", day: "numeric", month: "long" }), datum = fmt({ day: "numeric", month: "numeric" });
  const total = z(P.total), nach = Math.min(z(P.fertig), total), wartend = Math.min(z(P.wartend), nach), fertig = nach - wartend, rest = total - nach;
  const satz = !total ? "Die Pflanzenliste fehlt noch." : fertig === total ? `Alle ${nf(total)} Pflanzen sind fertig geprüft.` : `${nf(fertig)} von ${nf(total)} Pflanzen ${ein(fertig, "ist", "sind")} fertig geprüft.`;
  const topf = (n, c) => (c ? `<i class="${c}"></i>` : "<i></i>").repeat(n), mulde = (n, c) => (c ? `<b class="${c}"></b>` : "<b></b>").repeat(n);
  /* leere Mulden füllen die letzte Reihe, damit die Platte ein Rechteck bleibt (Handy 24, PC 36 Töpfe pro Reihe) */
  const pm = (24 - total % 24) % 24, pd = (36 - total % 36) % 36, mulden = mulde(Math.min(pm, pd), "") + (pm > pd ? mulde(pm - pd, "m") : mulde(pd - pm, "d"));
  const cf = s.cfLeer ? ["aus", `Tageslimit erreicht, wieder frei ab ${uhr(d0 + 24 * D)}${U}`] : z(s.cfPause) > jetzt ? ["pause", `kurze Pause bis ${uhr(z(s.cfPause))}${U}`] : ["an", "bereit"];
  const gq = !s.groqSchluessel ? ["leer", "kein Schlüssel eingetragen"] : z(s.groqPause) > jetzt ? ["pause", `Pause bis ${uhr(z(s.groqPause))}${U}`] : ["an", "bereit"];
  const wert = (k, v) => `<div><dt>${k}</dt><dd>${nf(v)}</dd></div>`, ki = (k, u, [c, t]) => `<div><dt>${k}<small>${u}</small></dt><dd class="${c}">${t}</dd></div>`;
  const plan = (zeit, text, an) => `<li><span class="zeit">${zeit}</span><span>${text}</span>${an ? '<span class="jetzt">läuft gerade</span>' : ""}</li>`;
  const seit = (datum(d0) === datum(jetzt) ? "" : "gestern, ") + uhr(d0);
  return `<!doctype html><html lang="de-CH"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#edf2ee" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#111b15" media="(prefers-color-scheme: dark)"><meta name="robots" content="noindex">
<title>Fotoprüfung: Stand</title><link rel="icon" href="/favicon.svg"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600&family=Newsreader:wght@500&display=swap"><style>${STAND_CSS}</style></head>
<body><main><a href="/">Zur Lernseite</a><h1>Fotoprüfung</h1>
<p class="intro">Die KI schaut sich die Fotos aus dem Internet an und sortiert sie nach ganzer Pflanze, Blatt und Blüte. Falsche Fotos fliegen raus. Öffnest du eine Pflanze, kommen ihre Fotos sofort dran.</p>
<p class="satz">${satz}</p>${wartend ? `<p class="unter">Bei ${nf(wartend)} ${ein(wartend, "Pflanze", "Pflanzen")} warten noch Fotos auf die KI.</p>` : ""}
${total ? `<div class="schale" aria-hidden="true">${topf(fertig, "f")}${topf(wartend, "w")}${topf(rest, "")}${mulden}</div>
<ul class="legende"><li><i class="f"></i>${nf(fertig)} fertig geprüft</li><li><i class="w"></i>${nf(wartend)} mit wartenden Fotos</li><li><i></i>${nf(rest)} noch nicht dran</li></ul>` : ""}
<h2>Fotos</h2><dl class="werte">${wert("brauchbar", z(s.fotos))}${wert("aussortiert", z(s.unklar))}${wert("warten auf die KI", z(s.offen))}${wert(`angeschaut seit ${seit}${U}`, z(H.cf) + z(H.groq))}${wert("davon in der Nachtschicht", z(H.nacht))}</dl>
<h2>KI</h2><dl class="ki">${ki("Cloudflare", "gratis, mit Tageslimit", cf)}${ki("Groq", "Reserve, wenn Cloudflare am Limit ist", gq)}</dl>
<h2>Zeitplan</h2><ol class="plan">${plan(`${uhr(d0 + 5 * D)}–${uhr(d0 + 19.75 * D)}`, "Alle 15 Minuten wird die nächste Pflanze nachgeschlagen.", h >= 5 && h < 20)}${plan(`${uhr(d0 + 20 * D)}–${uhr(d0 + 24 * D)}`, "Nachtschicht: Die KI prüft die wartenden Fotos.", h >= 20)}${plan(uhr(d0 + 24 * D), "Das Tageslimit der KI beginnt neu.", false)}</ol>
<p class="klein">Jede Pflanze wird nach 30 Tagen nochmals nachgeschlagen und geprüft.</p>
<p class="stand">Stand: ${tag(z(s.zeit) || jetzt)}, ${uhr(z(s.zeit) || jetzt)}${U}. <a href="">Neu laden</a></p></main></body></html>`;
}
/* Foto-Endpunkte: alles läuft im Foto-Gedächtnis (eine Instanz für alle Seiten) */
async function fotosApi(env, was, req, seite) {
  if (!env.FOTOS) return new Response("Foto-Gedächtnis fehlt", { status: 502 });
  let body = {}; if (req) { try { body = await req.json(); } catch (e) {} }
  try {
    const st = env.FOTOS.get(env.FOTOS.idFromName("alle"));
    const r = was === "pruefen" ? await st.pruefen(body) : was === "waehlen" ? await st.waehlen(body) : await st.stand();
    if (r && r.limit) return new Response("Tageslimit", { status: 429 });
    if (seite) return new Response(standSeite(r, Date.now()), { headers: STAND_KOPF });
    return Response.json(r, { headers: { "cache-control": "no-store" } });
  } catch (e) { return new Response("Foto-Gedächtnis: " + String(e && e.message || e).slice(0, 120), { status: 502 }); }
}
export default {
  /* Cron: tagsüber nur nachschlagen (kostet keine KI), nachts (20–24 Uhr UTC) Restkontingent für die Warteschlange */
  async scheduled(controller, env, ctx) {
    if (!env.FOTOS || !LISTE.length) return;
    const st = env.FOTOS.get(env.FOTOS.idFromName("alle"));
    const a = await st.arbeit(controller.cron === "* 20-23 * * *");
    if (a.art === "suchen") {
      let c = null; try { c = await wkCands(a.la); } catch (e) {}
      if (c && c.cand.length) await st.vormerkenPflanze(a.la, a.typ, c.cand.map(x => ({ u: x.u })), a.wieder);
    } else if (a.art === "pruefen") await st.schicht();
  },
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    /* Herkunft prüfen: andere Webseiten dürfen die KI nicht brauchen. Ausnahme: die Stand-Seite (nur Zahlen, auch per Link aus dem Chat) */
    if (url.pathname.startsWith("/api/") && !(req.method === "GET" && url.pathname === "/api/fotos-stand")) {
      const o = req.headers.get("origin");
      if ((o && o !== url.origin) || req.headers.get("sec-fetch-site") === "cross-site") return new Response("Nicht erlaubt", { status: 403 });
    }
    if (url.pathname === "/api/fotos-pruefen" && req.method === "POST") return fotosApi(env, "pruefen", req);
    /* Stand: Browser bekommt die Seite, Programme JSON (?json erzwingt JSON) */
    if (url.pathname === "/api/fotos-stand" && req.method === "GET") return fotosApi(env, "stand", null, !url.searchParams.has("json") && /text\/html/i.test(req.headers.get("accept") || ""));
    if (url.pathname === "/api/pruefen" && req.method === "POST") return pruefen(req, env);
    if (url.pathname === "/api/fotos-waehlen" && req.method === "POST") return fotosApi(env, "waehlen", req);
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
HUB = "josua-eicher"  # dieser Worker hält das Foto-Gedächtnis und macht die Nachtschicht
cfg = {"name": name, "main": "worker.js", "compatibility_date": "2025-09-01",
       "assets": {"directory": ".", "binding": "ASSETS", "run_worker_first": ["/api/*"]},
       "ai": {"binding": "AI"}}
if name == HUB:
    cfg["durable_objects"] = {"bindings": [{"name": "FOTOS", "class_name": "FotoGedaechtnis"}]}
    cfg["migrations"] = [{"tag": "v1", "new_sqlite_classes": ["FotoGedaechtnis"]}]
    cfg["triggers"] = {"crons": ["* 20-23 * * *", "*/15 5-19 * * *"]}
else:
    cfg["durable_objects"] = {"bindings": [{"name": "FOTOS", "class_name": "FotoGedaechtnis", "script_name": HUB}]}
open("wrangler.jsonc", "w", encoding="utf-8").write(json.dumps(cfg, indent=2) + "\n")
open(".assetsignore", "w").write("werkzeug\nworker.js\nwrangler.jsonc\n.git\n.gitignore\nLIESMICH.txt\n.assetsignore\ndocs\n.superpowers\n")
# öffentliche Seite: Endpunkt bekannt machen
s2 = s if 'window.PK_API="/api/angaben"' in s else s.replace("<script>", '<script>window.PK_API="/api/angaben";</script><script>', 1)
open("index.html", "w", encoding="utf-8").write(s2)
print("worker ok", name)
