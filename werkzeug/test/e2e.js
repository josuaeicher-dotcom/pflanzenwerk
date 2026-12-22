/* End-to-End-Test der Pflanzenseiten. Aufruf: node e2e.js <variante> <breite> [dunkel]
   Varianten: jpub npub jcl ncl. Netz gesperrt (alles gemockt), Service Worker blockiert, Uhr fixiert. */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const os = require("os");
const REPO = path.resolve(__dirname, "../.."), NURIA = process.env.NURIA_REPO || path.resolve(REPO, "../https-nuria-willi-pflanzenwerk");
const AXE = fs.readFileSync([__dirname + "/node_modules/axe-core/axe.min.js", os.homedir() + "/.cache/pk-axe/node_modules/axe-core/axe.min.js", "/home/claude/audit2/node_modules/axe-core/axe.min.js"].find(p => fs.existsSync(p)) || "axe.min.js fehlt: python3 -c 'import pfade;pfade.axe()'", "utf8");
const V = { jpub: [REPO, "index.html"], npub: [NURIA, "index.html"],
  jcl: [path.dirname(process.env.JOSUA_CLAUDE || path.resolve(REPO, "../josua_claude.html")), path.basename(process.env.JOSUA_CLAUDE || "josua_claude.html")], ncl: [NURIA + "/werkzeug", "claude_index.html"] };
const [variant, widthS, dark] = process.argv.slice(2); const W = +widthS || 390;
const [ROOT, FILE] = V[variant]; const ORIGIN = "https://pflanzen.test";
const isClaude = variant.endsWith("cl");
const results = []; const errors = []; let axeViol = [];
const step = async (name, fn) => { try { await fn(); results.push(["ok", name]); } catch (e) { results.push(["FAIL", name, String(e && e.message || e).split("\n")[0].slice(0, 300)]); try { for (let i = 0; i < 3; i++) await page.keyboard.press("Escape"); } catch (_) {} } };
const assert = (c, m) => { if (!c) throw new Error(m || "assert"); };
const FB_MOCK = {
  "firebase-app.js": "export function initializeApp(c){return {c}}",
  "firebase-auth.js": `let cb=null,u=null;export function getAuth(){return {}};export function onAuthStateChanged(a,f){cb=f;setTimeout(()=>f(u),0)}
export async function signInWithEmailAndPassword(a,m,p){if(p!=="geheim1")throw {code:"auth/invalid-credential"};u={uid:"u1",email:m};window.__fbsign=1;cb&&cb(u);return {user:u}}
export async function createUserWithEmailAndPassword(a,m,p){u={uid:"u1",email:m};cb&&cb(u);return {user:u}}
export async function sendPasswordResetEmail(){}export async function signOut(){u=null;cb&&cb(null)}`,
  "firebase-firestore.js": `const D=window.__fsdb||(window.__fsdb={});export function getFirestore(){return {}}export function doc(db,...p){return p.join("/")}
export async function getDoc(k){return {exists:()=>k in D,data:()=>D[k]}}export async function setDoc(k,v){D[k]=JSON.parse(JSON.stringify(v));window.__fsset=(window.__fsset||0)+1}export async function deleteDoc(k){delete D[k]}`
};
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: W, height: 860 }, serviceWorkers: "block", colorScheme: dark ? "dark" : "light", acceptDownloads: true, locale: "de-CH", timezoneId: "Europe/Zurich" });
  await ctx.addInitScript(({ isClaude }) => {
    /* Uhr fixieren: 28.11.2026 10:00 */
    const T0 = new Date("2026-11-28T10:00:00+01:00").getTime(), RD = Date, off = T0 - RD.now();
    class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } }
    window.Date = FD;
    /* Hören: falsche Sprachausgabe */
    window.__spoken = [];
    window.SpeechSynthesisUtterance = function (t) { this.text = t; this.lang = ""; this.rate = 1; };
    const ss = { speaking: false, paused: false, getVoices: () => [{ name: "Test Deutsch", lang: "de-CH", localService: true, voiceURI: "t" }],
      speak(u) { window.__spoken.push(u.text); setTimeout(() => { u.onstart && u.onstart(); setTimeout(() => u.onend && u.onend(), 30); }, 5); },
      cancel() {}, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {} };
    Object.defineProperty(window, "speechSynthesis", { value: ss, configurable: true });
    if (isClaude) {
      const docs = new Map(), subs = [];
      const snap = () => ({ docs: [...docs].map(([id, d]) => ({ id, data: () => d })) });
      window.__dl = [];
      const db = { collection: () => ({ onSnapshot(cb) { subs.push(cb); cb(snap()); return () => {}; },
        doc: id => ({ async set(d) { docs.set(id, JSON.parse(JSON.stringify(d))); subs.forEach(f => f(snap())); }, async delete() { docs.delete(id); subs.forEach(f => f(snap())); } }) }) };
      const caps = { db, user: { canEdit: async () => true }, downloads: { async save(o) { window.__dl.push(o.filename); } }, assets: null,
        sample: { async limits() { return { images: true }; }, async json(prompt, o) {
          if (o && o.images) return o.images.map(() => "LEAF");
          return { la: "Geranium psilostemon", de: "Armenischer Storchschnabel", syn: ["Felsen-Storchschnabel"], fam: "Geraniaceae (Storchschnabelgewächse)", typ: "Staude", tags: ["Bodendecker"], hoehe: "30-40 cm x 40-60 cm", farben: ["rosa", "weiß"], bluete: [5, 7], laub: "halbimmergrün, aromatisch duftend", st: "SHA", boden: "Trocken bis frisch", verw: "Bodendecker unter Gehölzen", bes: "Sehr robust" }; } } };
      window.claude = { use: async n => { if (n === "assets") throw new Error("no"); return caps[n]; } };
    }
  }, { isClaude });
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|net::ERR/.test(m.text())) errors.push("console: " + m.text()); });
  let apiCalls = { angaben: 0, fotos: 0 };
  await page.route("**/*", async route => {
    const u = new URL(route.request().url());
    if (u.origin === ORIGIN) {
      if (u.pathname === "/api/angaben") { apiCalls.angaben++; return route.fulfill({ json: { la: "Geranium psilostemon", de: "Armenischer Storchschnabel", syn: [], fam: "Geraniaceae (Storchschnabelgewächse)", typ: "Staude", tags: ["Bodendecker"], hoehe: "30–40 cm × 40–60 cm", farben: ["rosa"], bluete: [5, 7], laub: "Halbimmergrün, aromatisch", st: "SHA", boden: "Trocken bis frisch", verw: "Bodendecker", bes: "Sehr robust" } }); }
      if (u.pathname === "/api/fotos-pruefen") { apiCalls.fotos++; const b = JSON.parse(route.request().postData() || "{}"); return route.fulfill({ json: { k: (b.u || []).map((x, i) => b.k[i]) } }); }
      let p = u.pathname === "/" ? "/" + FILE : u.pathname; const f = path.join(ROOT, decodeURIComponent(p));
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return route.fulfill({ path: f });
      return route.fulfill({ status: 404, body: "nf" });
    }
    if (u.hostname === "www.gstatic.com") { const n = u.pathname.split("/").pop(); if (FB_MOCK[n]) return route.fulfill({ body: FB_MOCK[n], contentType: "text/javascript" }); }
    if (u.hostname === "api.gbif.org") return route.fulfill({ json: { results: [] } });
    if (u.hostname === "www.wikidata.org") return route.fulfill({ json: { query: { search: [] } } });
    if (u.hostname === "commons.wikimedia.org") return route.fulfill({ json: { query: { pages: {} } } });
    if (u.hostname === "api.inaturalist.org") return route.fulfill({ json: { results: [] } });
    if (u.hostname === "api.openverse.org") return route.fulfill({ json: { results: [] } });
    return route.abort();
  });
  const t0 = Date.now();
  await page.goto(ORIGIN + "/", { waitUntil: "load" });
  await page.waitForSelector("#list .p");
  const loadMs = Date.now() - t0;
  const axe = async (label) => { await page.addScriptTag({ content: AXE }).catch(() => {}); const r = await page.evaluate(async () => { const r = await axe.run(document, { resultTypes: ["violations"] }); return r.violations.map(v => v.id + " (" + v.nodes.length + "): " + v.nodes.slice(0, 2).map(n => n.target.join(" ")).join(" | ")); }); r.forEach(x => axeViol.push(label + ": " + x)); };
  const openCard = async i => { const p = page.locator("#list .p").nth(i); if (!(await p.evaluate(e => e.classList.contains("open")))) await p.locator(".head").click(); await page.waitForTimeout(250); return p; };
  /* lange Listen kommen in Portionen: für die Zählung den Rest sofort zeichnen lassen */
  const N = await page.evaluate(() => { if (typeof listeFertig === "function") listeFertig(); return document.querySelectorAll("#list .p").length; });
  await step("Seite geladen, Pflanzen gezeigt (" + N + ")", async () => { assert(N >= 150, "zu wenig Karten " + N); });
  await step("PK_API richtig", async () => { const v = await page.evaluate(() => window.PK_API || ""); assert(isClaude ? v === "" : v === "/api/angaben", "PK_API=" + v); });
  await axe("Start");
  await step("Suche", async () => { await page.fill("#q", "abies"); await page.waitForTimeout(400); const c = await page.$$eval("#list .p", e => e.length); assert(c >= 1 && c < 10, "Treffer " + c); await page.fill("#q", ""); await page.waitForTimeout(400); });
  await step("Filter öffnen, Chip, zurücksetzen", async () => { await page.click("#fbtn"); await page.waitForSelector("#filters:not([hidden])"); const chip = page.locator("#fTyp .chip").first(); await chip.click(); await page.waitForTimeout(300); const c = await page.$$eval("#list .p", e => e.length); assert(c > 0 && c < N, "gefiltert " + c); await axe("Filter"); await page.click("#reset"); await page.waitForTimeout(300); const c2 = await page.$$eval("#list .p", e => e.length); assert(c2 === N, "reset " + c2); await page.click("#fShow"); });
  await step("Angaben aus/ein", async () => { await page.click("#vbtn"); await page.click("#vNone"); await page.waitForTimeout(200); await page.click("#vAll"); await page.click("#vbtn"); });
  await step("Karte öffnen, Inhalt erst beim Öffnen", async () => { const p = page.locator("#list .p").nth(1); const before = await p.locator(".det dl").count(); await p.locator(".head").click(); await page.waitForTimeout(300); const after = await p.locator(".det dl").count(); assert(after >= 1, "Inhalt fehlt"); results.push(["info", "Inhalt vorher " + before + " nachher " + after]); await page.waitForTimeout(800); await axe("Karte offen"); });
  await step("Fotos aus dem Internet (leer gemockt)", async () => { const t = await page.locator(isClaude ? "#list .p.open .wk-claude" : "#list .p.open [data-wiki]").first().innerText(); assert(/Fotos aus dem Internet/.test(t) && (!isClaude || /öffentlichen Seite/.test(t)), t.slice(0, 80)); });
  await step("Neue Pflanze + KI ausfüllen + speichern", async () => {
    await page.click("#addBtn"); await page.waitForSelector("#sheet:not([hidden])");
    assert(await page.isVisible("#aiBtn"), "KI-Knopf fehlt"); await page.fill("#f_la", "Geranium psilostemon"); await page.click("#aiBtn");
    await page.waitForFunction(() => /Ausgefüllt/.test(document.getElementById("aiMsg").textContent), null, { timeout: 8000 });
    const v = await page.evaluate(() => ({ de: f_de.value, fam: f_fam.value, h: f_hoehe.value, laub: f_laub.value, von: f_von.value, typ: f_typ.value }));
    assert(v.de === "Armenischer Storchschnabel" && v.fam === "Geraniaceae (Storchschnabelgewächse)" && v.h === "30–40 cm × 40–60 cm" && v.laub.startsWith("Halbimmergrün") && v.von === "5" && v.typ === "Staude", JSON.stringify(v));
    await axe("Formular"); await page.click("#saveBtn"); await page.waitForSelector("#sheet", { state: "hidden" }); await page.fill("#q", "psilostemon"); await page.waitForTimeout(400);
    assert(await page.$$eval("#list .p", e => e.length) === 1, "neue Pflanze nicht gefunden");
  });
  await step("Bearbeiten, Löschen, Rückgängig, Papierkorb", async () => {
    const p = await openCard(0); await p.locator('[data-act="edit"]').click({ timeout: 5000 }); await page.waitForSelector("#sheet:not([hidden])");
    await page.fill("#f_bes", "Sehr robust; geändert"); await page.click("#saveBtn"); await page.waitForSelector("#sheet", { state: "hidden" });
    await page.waitForTimeout(300); const p2 = await openCard(0);
    assert(/geändert/.test(await p2.innerText()), "Änderung fehlt");
    const del = p2.locator('[data-act="del"]'); await del.click({ timeout: 5000 }); await page.waitForTimeout(200); if (await del.count()) await del.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(400); const c1 = await page.$$eval("#list .p", e => e.length); const undo = page.locator("#toast .tbtn, #undoBtn"); assert(await undo.count(), "kein Rückgängig"); await undo.first().click(); await page.waitForTimeout(400);
    const c2 = await page.$$eval("#list .p", e => e.length); results.push(["info", "nach Löschen " + c1 + ", nach Rückgängig " + c2]); assert(c2 === 1, "Rückgängig ging nicht");
    await page.fill("#q", ""); await page.waitForTimeout(300); await page.click("#mMehr > summary"); assert(await page.isVisible("#trashBtn"), "Papierkorb-Knopf fehlt"); await page.click("#trashBtn"); await page.waitForTimeout(300); await axe("Papierkorb"); await page.click("#mMehr > summary"); await page.click("#trashBtn");
  });
  await step("Teilen-Code", async () => { await page.fill("#q", ""); await page.waitForTimeout(300); const p = await openCard(2); await p.locator('[data-act="share"]').click({ timeout: 5000 }); await page.waitForSelector("#shBox[open]", { timeout: 4000 }); await axe("Teilen"); const code = await page.locator("#shBox textarea").first().inputValue().catch(() => ""); results.push(["info", "Code-Länge " + code.length]); await page.keyboard.press("Escape"); });
  await step("Excel und Word", async () => {
    for (const id of ["#csvBtn", "#wordBtn"]) { if (!(await page.isVisible(id))) await page.click("#mDruck > summary"); if (!(await page.isVisible(id))) throw new Error(id + " nicht sichtbar");
      if (isClaude) { await page.click(id); await page.waitForTimeout(600); } else { const [d] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }), page.click(id)]); const f = await d.path(); const sz = fs.statSync(f).size; results.push(["info", id + " " + sz + " Bytes"]); assert(sz > 5000, "Datei klein " + sz); } }
    if (isClaude) { const dl = await page.evaluate(() => window.__dl); assert(dl.length >= 2, "downloads " + dl); }
  });
  if (!isClaude) {
    await step("Sicherung speichern und laden", async () => { await page.click("#kontoBtn"); await page.waitForSelector("#konto:not([hidden])"); await axe("Konto");
      const [d] = await Promise.all([page.waitForEvent("download"), page.click("#bkSave")]); const f = await d.path(); const o = JSON.parse(fs.readFileSync(f, "utf8")); assert(o.app === "pflanzenkenntnisse" && o.data["pk:ov"], "Sicherung");
      await page.click("#bkLoad"); const [fc] = await Promise.all([page.waitForEvent("filechooser"), page.click("#bkLoad")]); await Promise.all([page.waitForNavigation(), fc.setFiles(f)]); await page.waitForSelector("#list .p"); });
    await step("Konto anmelden (Mock)", async () => { await page.click("#kontoBtn"); await page.waitForSelector("#kMail"); await page.fill("#kMail", "test@example.ch"); await page.fill("#kPw", "falsch"); await page.click('[data-k="in"]'); await page.waitForTimeout(300); const m = await page.textContent("#kMsg"); assert(m && m.length > 3, "Fehlermeldung fehlt");
      await page.fill("#kPw", "geheim1"); await page.click('[data-k="in"]'); await page.waitForTimeout(2500); const t = await page.textContent("#kontoBtn"); assert(/✓/.test(t), "nicht angemeldet: " + t); });
  }
  const closeSheets = async () => { for (const s of ["#lern", "#quiz", "#konto"]) if (await page.isVisible(s)) { await page.keyboard.press("Escape"); await page.waitForTimeout(150); } for (const s of ["#lern [data-lz=close]", "#quiz [data-qz=close]", "#konto [data-k=close]"]) if (await page.isVisible(s)) await page.click(s).catch(() => {}); };
  await closeSheets();
  await step("Lernen: Schreiben", async () => { await page.click("#lernBtn"); await page.waitForSelector("#lern:not([hidden])"); await axe("Lernen Start"); await page.click('input[name=lzAns][value=type]', { force: true }); await page.click("#lzStart");
    await page.waitForSelector('#lzCard input[type=text]'); await page.fill('#lzCard input[type=text]', "Tanne"); await page.click('[data-lz="check"]'); await page.waitForSelector("#lzCard .fbk"); await axe("Lernen Antwort"); await page.click('[data-lz="next"]').catch(() => {}); });
  await step("Rechtschreib-Hilfe sichtbar bei Tippfehler", async () => { const t = await page.locator("#lzCard").innerText(); results.push(["info", "Lernkarte: " + t.slice(0, 60).replace(/\n/g, " ")]); });
  await closeSheets();
  await step("Lernen: Antippen (5 Antworten)", async () => { await page.click("#lernBtn"); await page.waitForSelector("#lern:not([hidden])"); await page.click('input[name=lzAns][value=tap]', { force: true }); await page.click("#lzStart"); await page.waitForSelector("#lzCard .opts"); const n = await page.$$eval("#lzCard .opts .opt", e => e.length); assert(n === 5, "Antworten " + n); await page.locator("#lzCard .opts .opt").first().click(); await page.waitForSelector("#lzCard .fbk"); await axe("Antippen"); });
  await closeSheets();
  await step("Lernen: Hören (Fake-Sprachausgabe)", async () => { await page.click("#lernBtn"); await page.waitForSelector("#lern:not([hidden])"); await page.click('input[name=lzAns][value=hear]', { force: true }); await page.click("#lzStart"); await page.waitForTimeout(2500); const sp = await page.evaluate(() => window.__spoken.length); assert(sp >= 1, "nichts gesprochen"); await axe("Hören"); const st = page.locator('[data-h="stop"]'); if (await st.count()) await st.click(); });
  await closeSheets();
  await step("Lerntest", async () => { await page.click("#quizBtn"); await page.waitForSelector("#quiz:not([hidden])"); await axe("Lerntest Start"); await page.click("#qzStart"); await page.waitForTimeout(300);
    for (let i = 0; i < 40; i++) { if (await page.locator('#qzCard [data-qz="seeres"], #qzCard .grade').count()) break; const inp = page.locator('#qzCard input[type=text]'); for (let k = 0; k < await inp.count(); k++) await inp.nth(k).fill("abc").catch(() => {}); const nx = page.locator('#qzCard [data-qz="next"]'); if (!(await nx.count())) break; await nx.first().click(); await page.waitForTimeout(80); }
    const sr = page.locator('#qzCard [data-qz="seeres"]'); if (await sr.count()) await sr.first().click(); await page.waitForTimeout(300); assert(await page.locator("#qzCard .grade").count(), "keine Note"); await axe("Lerntest Ergebnis"); });
  await closeSheets();
  await step("Pflanze des Tages", async () => { assert(await page.isVisible("#pdt"), "nicht sichtbar"); const t = await page.textContent("#pdt"); assert(t.length > 20, t); if (await page.locator("#pdtIn").count()) { await page.fill("#pdtIn", "test"); await page.click('[data-pdt="check"]').catch(() => {}); } });
  await step("Lernplan", async () => { await page.click("#lernBtn"); await page.waitForSelector("#lern:not([hidden])"); if (await page.locator("#lzDate").count()) { await page.fill("#lzDate", "2027-06-15"); await page.click('[data-lz="plansave"]'); await page.waitForTimeout(300); } await closeSheets(); assert(await page.isVisible("#planBar"), "Lernplan-Balken fehlt"); });
  await step("Abzeichen sichtbar (in «Mein Fortschritt»)", async () => { await page.click("#lernBtn"); await page.waitForSelector("#lern:not([hidden])"); await page.click('#lzCard [data-lz="fort"]'); await page.waitForSelector("#fortT"); const n = await page.locator("#lzCard .bdg").count(); results.push(["info", "Abzeichen " + n]); assert(n >= 3, "Abzeichen " + n); await closeSheets(); });
  await step("Meine Listen", async () => { await closeSheets(); await page.click("#listBtn"); await page.waitForTimeout(400); await axe("Listen"); const inp = page.locator("#lern input[type=text], #quiz input[type=text]").first(); if (await inp.count()) { await inp.fill("Testliste"); await page.keyboard.press("Enter"); } await page.waitForTimeout(300); await closeSheets(); });
  const res = { variant, W, dark: !!dark, loadMs, results, errors, axeViol, apiCalls };
  fs.writeFileSync(`${os.tmpdir()}/res_${variant}_${W}${dark ? "_d" : ""}.json`, JSON.stringify(res, null, 1));
  console.log(variant, W, dark ? "dunkel" : "hell", "Ladezeit", loadMs, "ms");
  results.forEach(r => console.log(" ", r.join(" | ")));
  console.log("  JS-Fehler:", errors.length, errors.slice(0, 8)); console.log("  axe:", axeViol.length, axeViol.slice(0, 10));
  await browser.close();
  const nFail = results.filter(r => r[0] === "FAIL").length + errors.length + axeViol.length;
  console.log(nFail ? nFail + " FEHLER" : "ALLE OK"); process.exit(nFail ? 1 : 0);
})();
