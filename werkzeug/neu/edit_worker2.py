import sys
p=sys.argv[1];s=open(p,encoding='utf-8').read()
if 'fotosWaehlen' in s: print('schon');sys.exit()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:60];s=s.replace(a,b)
rep('''export default {''','''/* ---- Karteikarten: unter 2–3 geprüften Fotos das beste für eine gedruckte Lernkarte wählen.
   Jedes Foto bekommt vom Bildmodell eine Note 1–9; das Ergebnis wird 60 Tage gemerkt (für alle Geräte). ---- */
const KK_ORG = { pflanze: "the whole plant (habit)", blatt: "the leaves", bluete: "the flowers" };
const PKEY = (k, u) => new Request("https://pk-fotowahl.cache/v1/" + k + "/" + encodeURIComponent(u));
async function pget(k, u) { try { const r = await caches.default.match(PKEY(k, u)); if (!r) return null; const n = +(await r.text()); return n >= 1 && n <= 9 ? n : null; } catch (e) { return null; } }
async function pput(k, u, v) { try { await caches.default.put(PKEY(k, u), new Response(String(v), { headers: { "cache-control": "public, max-age=5184000" } })); } catch (e) {} }
async function rate(env, la, k, img) {
  const q = `This photo will be printed on a learning flashcard to show ${KK_ORG[k]} of the plant ${la}. Rate from 1 to 9 how well it serves: it really shows ${KK_ORG[k]} clearly and typically, is sharp and well lit, the subject fills the picture, little clutter, no text, no people. Answer with one digit only.`;
  const t = textOf(await runAgree(env, VISION, { messages: [{ role: "user", content: q }], image: img, max_tokens: 4, temperature: 0 }));
  const m = /[1-9]/.exec(String(t)); return m ? +m[0] : null;
}
async function fotosWaehlen(req, env, ctx) {
  let body = {}; try { body = await req.json(); } catch (e) {}
  const la = String(body.la || "").trim().slice(0, 80);
  const items = Array.isArray(body.items) ? body.items.slice(0, 3) : [];
  if (la.length < 3 || !items.length) return Response.json({ b: [] }, { status: 400 });
  let limit = false, rated = 0;
  const b = await Promise.all(items.map(async it => {
    const k = it && Object.prototype.hasOwnProperty.call(KK_ORG, it.k) ? it.k : null;
    const us = Array.isArray(it && it.u) ? it.u.slice(0, 3).map(String) : [];
    if (!k || us.length < 2) return 0;
    const sc = await Promise.all(us.map(async u => {
      if (!IMG_HOSTS.test(u)) return 0;
      const c = await pget(k, u); if (c != null) { rated++; return c; }
      let img = null; try { img = await getImg(u); } catch (e) {}
      if (!img) return 0;
      try { const v = await rate(env, la, k, img); if (v != null) { rated++; ctx && ctx.waitUntil ? ctx.waitUntil(pput(k, u, v)) : await pput(k, u, v); return v; } }
      catch (e) { if (isLimit(e)) limit = true; }
      return 0;
    }));
    let best = 0; sc.forEach((v, i) => { if (v > sc[best]) best = i; }); return best;
  }));
  if (limit && !rated) return new Response("Tageslimit", { status: 429 });
  return Response.json({ b }, { headers: { "cache-control": "no-store" } });
}
export default {''')
rep('''    if (url.pathname === "/api/pruefen" && req.method === "POST") return pruefen(req, env);''','''    if (url.pathname === "/api/pruefen" && req.method === "POST") return pruefen(req, env);
    if (url.pathname === "/api/fotos-waehlen" && req.method === "POST") return fotosWaehlen(req, env, ctx);''')
open(p,'w',encoding='utf-8').write(s);print('ok',p)
