const TYPEN=["Nadelgehölz","Baum","Strauch","Kletterpflanze","Staude","Gras/Farn","Zwiebel/Knolle","Kraut/Gemüse","Beet-/Balkonpflanze","Kübelpflanze","Zimmerpflanze","Sukkulente","Wasserpflanze","Wildpflanze"];
const FLOR_T=["Frühlingsflor","Sommerflor","Herbstflor"];
const VERW=["Heckenpflanze","Bodendecker","Steingarten","Teich-/Uferpflanze","Grabbepflanzung","Gewürzpflanze","Heilpflanze","Schnittblume","Bienenweide","Vogelgehölz","Duftpflanze"];
const COL={weiss:["#f7f7f2","weiss"],gelb:["#f1cb3c","gelb"],orange:["#ee8a2b","orange"],rosa:["#ec9fb9","rosa"],rot:["#c8352f","rot"],violett:["#7a5aae","violett"],blau:["#4f78cc","blau"],gruen:["#7fa86a","grün"],braun:["#8b6446","braun"]};
const AI_PROMPT=la=>`Du bist Gärtner EFZ in der Schweiz und füllst eine Pflanzen-Lernkartei aus. Pflanze (botanischer Name): «${la}».
Antworte NUR mit einem JSON-Objekt. Schreibe alles in eigenen Worten, kurz wie im Beispiel, Schweizer Schreibweise (ss statt ß), Stand Schweiz/Mitteleuropa. Wenn du die Pflanze nicht sicher kennst: {"unbekannt":true}. Felder, die nicht passen (z. B. Blüte bei Farnen), leer lassen ("" bzw. [] bzw. null).
Felder:
- "la": korrekt geschriebener botanischer Name
- "de": gebräuchlicher deutscher Name
- "syn": weitere deutsche Namen (Liste, höchstens 3)
- "fam": "Lateinisch (Deutsch)", z. B. "Rosaceae (Rosengewächse)"
- "typ": genau eines von ${JSON.stringify(TYPEN)}
- "tags": Liste, nur aus ${JSON.stringify(FLOR_T.concat(VERW))}
- "hoehe": "Höhe × Breite", z. B. "1–2 m × 1–1,5 m" oder "30–40 cm"
- "farben": Blütenfarben, Liste nur aus ${JSON.stringify(Object.keys(COL))}
- "bluete": [vonMonat, bisMonat] als Zahlen 1–12, oder null
- "laub": beginnt mit Immergrün, Sommergrün oder Wintergrün, dann kurz die Blätter
- "st": Standort als Buchstaben: S=Sonne, H=Halbschatten, A=Schatten, z. B. "SH"
- "boden": kurz, z. B. "Frisch, humos, kalkarm"
- "verw": Verwendung, kurz
- "bes": Besonderes, kurz; schreibe "Giftig" dazu, wenn die Pflanze giftig ist
Beispiel für Abies alba: {"la":"Abies alba","de":"Weisstanne","syn":["Edeltanne","Tanne"],"fam":"Pinaceae (Kieferngewächse)","typ":"Nadelgehölz","tags":[],"hoehe":"30–50 m × 6–10 m","farben":["gruen"],"bluete":[5,5],"laub":"Immergrün, Nadeln unterseits mit 2 weissen Streifen","st":"HA","boden":"Frisch, tiefgründig, lehmig, kalkarm bis neutral","verw":"Forstbaum, Solitär in Parks","bes":"Zapfen aufrecht, zerfallen am Baum; Herzwurzler, sturmfest"}`;
const FREE_MODELS = ["@cf/openai/gpt-oss-120b", "@cf/meta/llama-3.3-70b-instruct-fp8-fast"];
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
async function askFree(env, prompt) {
  let last = null;
  for (const m of FREE_MODELS) {
    try {
      const r = m.includes("gpt-oss")
        ? await env.AI.run(m, { input: prompt, reasoning: { effort: "low" } })
        : await env.AI.run(m, { messages: [{ role: "user", content: prompt }], max_tokens: 800, temperature: 0.2 });
      const o = pickJson(textOf(r));
      if (o) return o;
    } catch (e) { last = e; }
  }
  if (last) throw last;
  return null;
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== "/api/angaben") return env.ASSETS.fetch(req);
    if (req.method !== "POST") return new Response("Nur POST", { status: 405 });
    let la = "";
    try { la = String((await req.json()).la || "").trim(); } catch (e) {}
    if (la.length < 3 || la.length > 80 || !/^[\p{L} .'’×x()\-]+$/u.test(la)) return Response.json({ unbekannt: true }, { status: 400 });
    const prompt = AI_PROMPT(la);
    try {
      let o = null;
      if (env.ANTHROPIC_API_KEY) { try { o = await askClaude(env, prompt); } catch (e) { o = null; } }
      if (!o) o = await askFree(env, prompt);
      return Response.json(o || { unbekannt: true }, { headers: { "cache-control": "no-store" } });
    } catch (e) {
      const m = String(e && e.message || e);
      return new Response(m.slice(0, 200), { status: /limit|quota|429|neuron/i.test(m) ? 429 : 502 });
    }
  }
};
