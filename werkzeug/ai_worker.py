"""Baut worker.js, wrangler.jsonc und .assetsignore für «Angaben automatisch ausfüllen» (Cloudflare Workers AI, Gratis-Kontingent).
Aufruf: python3 werkzeug/ai_worker.py <worker-name>   (im Repo-Ordner, nach dem Bauen von index.html)"""
import json, re, sys, os
name = sys.argv[1]
s = open("index.html", encoding="utf-8").read()
def grab(pat):
    m = re.search(pat, s, re.S); assert m, pat; return m.group(0)
consts = "\n".join([grab(r"const TYPEN=\[[^\]]*\];"), grab(r"const FLOR_T=\[[^\]]*\];"), grab(r"const VERW=\[[^\]]*\];"),
                    grab(r"const COL=\{.*?\};")])
prompt = grab(r"const AI_PROMPT=la=>`.*?`;")
worker = consts + "\n" + prompt + r'''
const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
function pickJson(t) {
  if (t && typeof t === "object") return t;
  t = String(t || ""); const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== "/api/angaben") return env.ASSETS.fetch(req);
    if (req.method !== "POST") return new Response("Nur POST", { status: 405 });
    let la = "";
    try { la = String((await req.json()).la || "").trim(); } catch (e) {}
    if (la.length < 3 || la.length > 80 || !/^[\p{L} .'’×x()\-]+$/u.test(la)) return Response.json({ unbekannt: true }, { status: 400 });
    try {
      const r = await env.AI.run(MODEL, { messages: [{ role: "user", content: AI_PROMPT(la) }], max_tokens: 800, temperature: 0.2 });
      const o = pickJson(r && r.response);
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
