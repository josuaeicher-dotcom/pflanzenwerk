# Task 2: Durable Object FotoGedaechtnis (Gedächtnis, Jury, Groq) in die Worker-Vorlage von ai_worker.py
import sys
f=sys.argv[1] if len(sys.argv)>1 else "/home/claude/repo/werkzeug/ai_worker.py"
s=open(f,encoding="utf-8").read()
assert "class FotoGedaechtnis" not in s
# 1) Import ganz oben im erzeugten Worker
old='worker = consts + "\\n" + prompt + r\'\'\''
assert s.count(old)==1
s=s.replace(old,'worker = \'import { DurableObject } from "cloudflare:workers";\\n\' + consts + "\\n" + prompt + r\'\'\'',1)
# 2) Klasse vor «export default»
DO=r'''/* ---- Foto-Gedächtnis (Durable Object mit SQLite): jedes Foto nur einmal prüfen – für alle Seiten, Geräte und Leute.
   Neue Fotos prüft die Cloudflare-Jury; ist deren Tageskontingent leer, Groq (gleiches Qwen-Modell wie in der Jury);
   sonst kommen sie in die Warteschlange für die Nachtschicht. ---- */
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions", GROQ_MODEL = "qwen/qwen3.8-27b", URTEIL_V = 5;
const istTagesLimit = e => /4006|daily|neuron/i.test(String(e && e.message || e));
const istKurzLimit = e => /limit|quota|429|capacity|3040/i.test(String(e && e.message || e));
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
      "CREATE TABLE IF NOT EXISTS pflanze(la TEXT PRIMARY KEY, n INTEGER DEFAULT 0, fertig INTEGER DEFAULT 0, t INTEGER)",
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
    this.sql.exec("DELETE FROM offen WHERE u=?", u);
  }
  vormerken(u, la, typ, prio) {
    const da = this.sql.exec("SELECT prio FROM offen WHERE u=?", u).toArray();
    if (da.length) { if (prio < da[0].prio) this.sql.exec("UPDATE offen SET prio=?, la=?, typ=? WHERE u=?", prio, la, typ, u); return true; }
    if (this.sql.exec("SELECT COUNT(*) AS n FROM offen").one().n >= this.MAX_OFFEN) return false;
    if (prio === 0) { if (this.zaehler().neuOffen >= this.MAX_NEU_TAG) return false; this.zaehle("neuOffen"); }
    this.sql.exec("INSERT INTO offen(u, la, typ, prio, n, t) VALUES(?, ?, ?, ?, 0, ?)", u, la, typ, prio, this.jetzt());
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
  async stand() {
    const c = q => this.sql.exec(q).one().n;
    return { fotos: c("SELECT COUNT(*) AS n FROM foto WHERE k IS NOT NULL"), unklar: c("SELECT COUNT(*) AS n FROM foto WHERE k IS NULL"), offen: c("SELECT COUNT(*) AS n FROM offen"),
      pflanzen: { fertig: c("SELECT COUNT(*) AS n FROM pflanze WHERE fertig=1"), total: typeof LISTE === "undefined" ? 0 : LISTE.length },
      heute: this.zaehler(), cfLeer: this.wert("cf_leer") === this.heute(), cfPause: +(this.wert("cf_pause") || 0), groqPause: +(this.wert("groq_pause") || 0), groqSchluessel: !!this.env.GROQ_API_KEY };
  }
}
'''
anchor="export default {\n  async fetch(req, env, ctx) {"
assert s.count(anchor)==1
s=s.replace(anchor,DO+anchor,1)
open(f,"w",encoding="utf-8").write(s);print("ok")
