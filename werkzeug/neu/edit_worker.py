import sys
p=sys.argv[1];s=open(p,encoding='utf-8').read()
if 'CHK-SHARED' in s: print('schon');sys.exit()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:60];s=s.replace(a,b)
rep('+ "\\n" + grab(r"const wkWord=t=>\\{.*?\\};")', '+ "\\n" + grab(r"const wkWord=t=>\\{.*?\\};") + "\\n" + grab(r"/\\*CHK-SHARED\\*/.*?/\\*/CHK-SHARED\\*/")')
rep('''export default {''','''/* ---- «Stimmt etwas nicht?»: eine Angabe prüfen. Mit Claude-Schlüssel Claude, sonst das stärkste Gratis-Modell mit gründlichem Nachdenken ---- */
function pickObj(t) {
  if (t && typeof t === "object" && !Array.isArray(t)) return t.urteil ? t : null;
  t = String(t || ""); const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
}
async function pruefen(req, env) {
  let b = {}; try { b = await req.json(); } catch (e) {}
  const la = String(b.la || "").trim(), f = String(b.feld || "");
  if (la.length < 3 || la.length > 80 || !/^[\\p{L}\\d .'’‘"×x()\\-]+$/u.test(la) || !Object.prototype.hasOwnProperty.call(CHK_F, f)) return new Response("Ungültig", { status: 400 });
  const st = b.steck && typeof b.steck === "object" && !Array.isArray(b.steck) ? b.steck : {}, p = { la };
  for (const k of Object.keys(CHK_F)) {
    if (k === "la") continue; const v = st[k];
    if (typeof v === "string") p[k] = v.slice(0, 300);
    else if (Array.isArray(v)) p[k] = v.slice(0, 12).map(x => typeof x === "number" ? x : String(x).slice(0, 60));
  }
  const hint = String(b.hinweis || "").replace(/[\\u0000-\\u001f]+/g, " ").slice(0, 300);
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
export default {''')
rep('''    if (url.pathname === "/api/fotos-pruefen" && req.method === "POST") return fotosPruefen(req, env, ctx);''','''    if (url.pathname === "/api/fotos-pruefen" && req.method === "POST") return fotosPruefen(req, env, ctx);
    if (url.pathname === "/api/pruefen" && req.method === "POST") return pruefen(req, env);''')
open(p,'w',encoding='utf-8').write(s);print('worker-vorlage ok',p)
