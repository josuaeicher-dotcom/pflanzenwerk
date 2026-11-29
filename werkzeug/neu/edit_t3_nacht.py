# Task 3: Nachtschicht + Nachschlagen auf dem Server (ai_worker.py) und Bau-Reihenfolge (bauen.sh)
import sys
f="/home/claude/repo/werkzeug/ai_worker.py"; s=open(f,encoding="utf-8").read()
assert "const LISTE" not in s
# 1) Liste aller Pflanzen beider Seiten + geteilter Nachschlage-Code
old='prompt = grab(r"/\\*AI-SHARED\\*/'
assert s.count(old)==1
add='''def base_of(html):
    i = html.index("const BASE=")
    d, _ = json.JSONDecoder().raw_decode(html[i + len("const BASE="):])
    return d
def kurz(la):
    la = re.sub(r"\\s*['\u2018\u2019\\"].*$", "", la)
    la = re.sub(r"\\s+(var\\.|subsp\\.|ssp\\.|f\\.)\\s.*$", "", la)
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
lookup = grab(r"const fold=[^\\n]*\\n") + grab(r"const WK_KEY=[^\\n]*\\n") + grab(r"const WK_KINDS=[^\\n]*\\n") + r\'\'\'
/* Nachschlagen auf dem Server (Nachtschicht): gleicher Code wie auf der Seite, nur Anfragen mit User-Agent und Text ohne DOM */
const UA = "Pflanzenkenntnisse-Lernseite/1.0 (https://josua-eicher.pflanzenwerk.workers.dev)";
async function wkJson(u) { const r = await fetch(u, { headers: { "user-agent": UA, "api-user-agent": UA } }); if (!r.ok) throw new Error(r.status); return r.json(); }
const wkStrip = h => String(h || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, \'"\').replace(/&#0*39;|&apos;/g, "\'").replace(/\\s+/g, " ").trim().slice(0, 80);
\'\'\' + grab(r"/\\*WK-LOOKUP\\*/.*?/\\*/WK-LOOKUP\\*/") + "\\nconst LISTE = " + json.dumps(LISTE, ensure_ascii=False) + ";\\n"
'''
s=s.replace(old,add+old,1)
old2='worker = \'import { DurableObject } from "cloudflare:workers";\\n\' + consts + "\\n" + prompt + r\'\'\''
assert s.count(old2)==1
s=s.replace(old2,'worker = \'import { DurableObject } from "cloudflare:workers";\\n\' + consts + "\\n" + prompt + "\\n" + lookup + r\'\'\'',1)
# 2) Tabelle pflanze mit Zeit des letzten Versuchs
o3='"CREATE TABLE IF NOT EXISTS pflanze(la TEXT PRIMARY KEY, n INTEGER DEFAULT 0, fertig INTEGER DEFAULT 0, t INTEGER)",'
assert s.count(o3)==1
s=s.replace(o3,'"CREATE TABLE IF NOT EXISTS pflanze(la TEXT PRIMARY KEY, n INTEGER DEFAULT 0, fertig INTEGER DEFAULT 0, t INTEGER, vt INTEGER)",',1)
# 3) Methoden der Nachtschicht im Durable Object (vor stand())
o4='  async stand() {\n    const c = q => this.sql.exec(q).one().n;'
assert s.count(o4)==1
NACHT=r'''  anzahlOffen() { return this.sql.exec("SELECT COUNT(*) AS n FROM offen").one().n; }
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
'''
s=s.replace(o4,NACHT+o4,1)
# 4) Cron-Handler
o5="export default {\n  async fetch(req, env, ctx) {"
assert s.count(o5)==1
s=s.replace(o5,'''export default {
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
  async fetch(req, env, ctx) {''',1)
open(f,"w",encoding="utf-8").write(s)
# 5) bauen.sh: erst beide Seiten, dann Worker (Josua bekommt Nurias Liste)
b="/home/claude/repo/werkzeug/bauen.sh"; t=open(b,encoding="utf-8").read()
o6='''cd "$J" && python3 werkzeug/josua_bauen.py "$SRC" >/dev/null && python3 werkzeug/ai_worker.py josua-eicher && python3 werkzeug/josua_stil.py "$SRC" "$OUT" >/dev/null
cd "$N" && python3 werkzeug/nuria_bauen.py "$SRC" "$SRC" >/dev/null && python3 werkzeug/ai_worker.py nuria-willi'''
assert o6 in t
t=t.replace(o6,'''cd "$J" && python3 werkzeug/josua_bauen.py "$SRC" >/dev/null && python3 werkzeug/josua_stil.py "$SRC" "$OUT" >/dev/null
cd "$N" && python3 werkzeug/nuria_bauen.py "$SRC" "$SRC" >/dev/null
# Worker zuletzt: Josuas Worker bekommt die Pflanzen beider Seiten (Nachtschicht), Nurias Worker nutzt dasselbe Foto-Gedächtnis
cd "$J" && python3 werkzeug/ai_worker.py josua-eicher "$N/index.html"
cd "$N" && python3 werkzeug/ai_worker.py nuria-willi''')
open(b,"w",encoding="utf-8").write(t)
print("ok")
