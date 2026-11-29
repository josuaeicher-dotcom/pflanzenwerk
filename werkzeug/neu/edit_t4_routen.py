# Task 4: Foto-Endpunkte ans Foto-Gedächtnis, alter Cache-Speicher weg, Konfiguration je Worker
import re
f="/home/claude/repo/werkzeug/ai_worker.py"; s=open(f,encoding="utf-8").read()
# 1) alter Cache-Speicher + alte Endpunkt-Funktionen entfernen
a=s.index("/* Ergebnis pro Foto 60 Tage im Cloudflare-Cache merken")
b=s.index("async function judge(env, la, typ, img) {")
s=s[:a]+s[b:]
a=s.index("async function fotosPruefen(req, env, ctx) {")
b=s.index("/* ---- «Stimmt etwas nicht?»")
s=s[:a]+s[b:]
s=s.replace("   Jedes Foto bekommt vom Bildmodell eine Note 1–9; das Ergebnis wird 60 Tage gemerkt (für alle Geräte). ---- */","   Jedes Foto bekommt von Clef eine Note; das Foto-Gedächtnis merkt sie für alle Seiten und Geräte. ---- */",1)
a=s.index("const PKEY = (k, u) =>"); b=s.index("async function rate(env, la, k, img) {")
s=s[:a]+s[b:]
a=s.index("async function fotosWaehlen(req, env, ctx) {"); b=s.index("/* ---- Foto-Gedächtnis (Durable Object mit SQLite)")
s=s[:a]+s[b:]
assert "caches.default" not in s and "fotosPruefen" not in s.replace("return fotosPruefen","") 
# 2) Endpunkte ans Gedächtnis
helper='''/* Foto-Endpunkte: alles läuft im Foto-Gedächtnis (eine Instanz für alle Seiten) */
async function fotosApi(env, was, req) {
  if (!env.FOTOS) return new Response("Foto-Gedächtnis fehlt", { status: 502 });
  let body = {}; if (req) { try { body = await req.json(); } catch (e) {} }
  try {
    const st = env.FOTOS.get(env.FOTOS.idFromName("alle"));
    const r = was === "pruefen" ? await st.pruefen(body) : was === "waehlen" ? await st.waehlen(body) : await st.stand();
    if (r && r.limit) return new Response("Tageslimit", { status: 429 });
    return Response.json(r, { headers: { "cache-control": "no-store" } });
  } catch (e) { return new Response("Foto-Gedächtnis: " + String(e && e.message || e).slice(0, 120), { status: 502 }); }
}
'''
anchor="export default {\n  /* Cron:"
assert s.count(anchor)==1
s=s.replace(anchor,helper+anchor,1)
o1='    if (url.pathname === "/api/fotos-pruefen" && req.method === "POST") return fotosPruefen(req, env, ctx);'
o2='    if (url.pathname === "/api/fotos-waehlen" && req.method === "POST") return fotosWaehlen(req, env, ctx);'
assert o1 in s and o2 in s
s=s.replace(o1,'    if (url.pathname === "/api/fotos-pruefen" && req.method === "POST") return fotosApi(env, "pruefen", req);\n    if (url.pathname === "/api/fotos-stand" && req.method === "GET") return fotosApi(env, "stand", null);',1)
s=s.replace(o2,'    if (url.pathname === "/api/fotos-waehlen" && req.method === "POST") return fotosApi(env, "waehlen", req);',1)
# 3) Konfiguration je Worker
o3='''open("wrangler.jsonc", "w", encoding="utf-8").write(json.dumps({
    "name": name, "main": "worker.js", "compatibility_date": "2025-09-01",
    "assets": {"directory": ".", "binding": "ASSETS", "run_worker_first": ["/api/*"]},
    "ai": {"binding": "AI"}}, indent=2) + "\\n")
open(".assetsignore", "w").write("werkzeug\\nworker.js\\nwrangler.jsonc\\n.git\\n.gitignore\\nLIESMICH.txt\\n.assetsignore\\n")'''
assert o3 in s, "konfig"
s=s.replace(o3,'''HUB = "josua-eicher"  # dieser Worker hält das Foto-Gedächtnis und macht die Nachtschicht
cfg = {"name": name, "main": "worker.js", "compatibility_date": "2025-09-01",
       "assets": {"directory": ".", "binding": "ASSETS", "run_worker_first": ["/api/*"]},
       "ai": {"binding": "AI"}}
if name == HUB:
    cfg["durable_objects"] = {"bindings": [{"name": "FOTOS", "class_name": "FotoGedaechtnis"}]}
    cfg["migrations"] = [{"tag": "v1", "new_sqlite_classes": ["FotoGedaechtnis"]}]
    cfg["triggers"] = {"crons": ["* 20-23 * * *", "*/15 5-19 * * *"]}
else:
    cfg["durable_objects"] = {"bindings": [{"name": "FOTOS", "class_name": "FotoGedaechtnis", "script_name": HUB}]}
open("wrangler.jsonc", "w", encoding="utf-8").write(json.dumps(cfg, indent=2) + "\\n")
open(".assetsignore", "w").write("werkzeug\\nworker.js\\nwrangler.jsonc\\n.git\\n.gitignore\\nLIESMICH.txt\\n.assetsignore\\ndocs\\n.superpowers\\n")''',1)
open(f,"w",encoding="utf-8").write(s);print("ok")
