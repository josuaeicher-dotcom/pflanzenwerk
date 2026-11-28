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
const WK_VQ=la=>`Look at this photo of the plant "${la}". What does the photo MAINLY show? Reply with exactly one word:
PLANT = the whole plant or most of it, seen from some distance (a whole tree, a whole shrub, a whole clump, a plant in a bed or pot). A close-up of a single branch or twig is NOT PLANT.
LEAF = close-up of leaves, needles, fronds or a leafy twig or branch, without open flowers as the main subject. Young shoots count as LEAF.
FLOWER = close-up of one or more open flowers, flower clusters, catkins or conifer flowers (pollen cones / young female cones in bloom).
OTHER = fruit, mature cones, berries, seeds, bark, trunk, roots, only buds, a drawing, a herbarium sheet, text, a map, people, animals, or no plant visible.
One word only.`;
const wkWord=t=>{t=String(t||"").toUpperCase();return /PLANT/.test(t)?"pflanze":/LEAF/.test(t)?"blatt":/FLOWER/.test(t)?"bluete":/OTHER/.test(t)?"x":null};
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
/* ---- Fotos prüfen: was zeigt ein Foto? (Bildmodell von Cloudflare, Gratis-Kontingent) ---- */
const VISION = "@cf/meta/llama-3.2-11b-vision-instruct";
const IMG_HOSTS = /^https:\/\/(upload\.wikimedia\.org|bs\.plantnet\.org|inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org|api\.openverse\.org|live\.staticflickr\.com|farm\d+\.staticflickr\.com|api\.gbif\.org)\//;
function b64(buf) { const b = new Uint8Array(buf); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
async function looks(env, la, u) {
  const r = await fetch(u, { headers: { "user-agent": "Pflanzenkenntnisse-Lernseite/1.0 (Gaertner-Ausbildung)" }, cf: { cacheTtl: 86400, cacheEverything: true } });
  if (!r.ok) return null;
  const ct = (r.headers.get("content-type") || "").split(";")[0].trim();
  if (!/^image\/(jpeg|png|webp)$/.test(ct)) return null;
  const buf = await r.arrayBuffer();
  if (buf.byteLength > 1500000) return null;
  const input = { messages: [{ role: "user", content: WK_VQ(la) }], image: `data:${ct};base64,${b64(buf)}`, max_tokens: 6, temperature: 0 };
  let res;
  try { res = await env.AI.run(VISION, input); }
  catch (e) {
    if (/agree|licen/i.test(String(e && e.message || e))) { await env.AI.run(VISION, { prompt: "agree" }); res = await env.AI.run(VISION, input); }
    else throw e;
  }
  return wkWord(textOf(res));
}
async function fotosPruefen(req, env) {
  let body = {};
  try { body = await req.json(); } catch (e) {}
  const la = String(body.la || "").trim().slice(0, 80);
  const list = Array.isArray(body.u) ? body.u.slice(0, 25).map(String) : [];
  if (la.length < 3 || !list.length) return Response.json({ k: [] }, { status: 400 });
  const out = new Array(list.length).fill(null);
  let limit = false;
  for (let i = 0; i < list.length; i += 5) {
    await Promise.all(list.slice(i, i + 5).map(async (u, j) => {
      if (!IMG_HOSTS.test(u)) return;
      try { out[i + j] = await looks(env, la, u); }
      catch (e) { if (/limit|quota|429|neuron/i.test(String(e && e.message || e))) limit = true; }
    }));
    if (limit) break;
  }
  if (limit && out.every(x => x === null)) return new Response("Tageslimit", { status: 429 });
  return Response.json({ k: out }, { headers: { "cache-control": "no-store" } });
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/api/fotos-pruefen" && req.method === "POST") return fotosPruefen(req, env);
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
