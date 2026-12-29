// Test: Zusammenführen von zwei Geräten (pkMerge) ohne Browser. Aufruf: node werkzeug/test/t_abgleich.mjs
import fs from "fs"; import vm from "vm";
const code = fs.readFileSync(new URL("../abgleich.js", import.meta.url), "utf8");
const ctx = { console, setTimeout: () => 0 }; vm.createContext(ctx); vm.runInContext(code + "\nthis.pkMerge=pkMerge;", ctx);
const M = ctx.pkMerge;
let fails = 0; const ok = (c, m) => { console.log((c ? "ok " : "FAIL ") + m); if (!c) fails++; };
const J = JSON.stringify;
// 1) verschiedene Schlüssel: beide Änderungen bleiben
let r = M({ "pk:a": "1", "pk:b": "neuB" }, { "pk:a": "1", "pk:b": "altB" }, { "pk:a": "neuA", "pk:b": "altB" }, {}, {});
ok(r.data["pk:a"] === "neuA" && r.data["pk:b"] === "neuB", "verschiedene Schlüssel: beide Änderungen bleiben");
// 2) gleicher Schlüssel, verschiedene Pflanzen im Lernstand: beide bleiben
const B = J({ abies: { r: 1 }, acer: { r: 1 } });
r = M({ "pk:stats": J({ abies: { r: 2 }, acer: { r: 1 } }) }, { "pk:stats": B }, { "pk:stats": J({ abies: { r: 1 }, acer: { r: 5 }, rosa: { r: 1 } }) }, {}, {});
let s = JSON.parse(r.data["pk:stats"]);
ok(s.abies.r === 2 && s.acer.r === 5 && s.rosa.r === 1, "gleicher Schlüssel, verschiedene Pflanzen: beide bleiben " + r.data["pk:stats"]);
// 3) gleiche Angabe auf beiden geändert: die neuere gewinnt
r = M({ "pk:x": J({ a: 2 }) }, { "pk:x": J({ a: 1 }) }, { "pk:x": J({ a: 3 }) }, { "pk:x": 200 }, { "pk:x": 100 });
ok(JSON.parse(r.data["pk:x"]).a === 2, "Konflikt: neuere Änderung (dieses Gerät) gewinnt");
r = M({ "pk:x": J({ a: 2 }) }, { "pk:x": J({ a: 1 }) }, { "pk:x": J({ a: 3 }) }, { "pk:x": 100 }, { "pk:x": 200 });
ok(JSON.parse(r.data["pk:x"]).a === 3, "Konflikt: neuere Änderung (anderes Gerät) gewinnt");
// 4) Liste von Namen: Hinzufügen auf beiden, Löschen auf einem
r = M({ "pk:pick": J(["a", "b", "c", "x"]) }, { "pk:pick": J(["a", "b", "c"]) }, { "pk:pick": J(["a", "c", "y"]) }, {}, {});
ok(J(JSON.parse(r.data["pk:pick"]).sort()) === J(["a", "c", "x", "y"]), "Liste: Hinzufügen auf beiden, Löschen auf einem " + r.data["pk:pick"]);
// 5) Listen mit id (Meine Listen): neue Liste auf beiden Geräten, Name geändert auf einem
const L0 = [{ id: "l1", name: "Sommer", ids: ["a"] }];
r = M({ "pk:lists": J([{ id: "l1", name: "Sommerflor", ids: ["a"] }, { id: "l2", name: "Neu A", ids: [] }]) }, { "pk:lists": J(L0) }, { "pk:lists": J([{ id: "l1", name: "Sommer", ids: ["a", "b"] }, { id: "l3", name: "Neu B", ids: [] }]) }, {}, {});
const ls = JSON.parse(r.data["pk:lists"]);
ok(ls.length === 3 && ls.find(l => l.id === "l1").name === "Sommerflor" && J(ls.find(l => l.id === "l1").ids) === J(["a", "b"]), "Meine Listen: neue Listen von beiden, Name und Pflanzen zusammengeführt " + r.data["pk:lists"]);
// 6) gelöscht auf einem Gerät, unverändert auf dem anderen: bleibt gelöscht
r = M({ "pk:a": "1" }, { "pk:a": "1", "pk:b": "2" }, { "pk:a": "1", "pk:b": "2" }, {}, {});
ok(!("pk:b" in r.data), "auf einem Gerät gelöscht: bleibt gelöscht");
r = M({ "pk:a": "1" }, { "pk:a": "1", "pk:b": "2" }, { "pk:a": "1", "pk:b": "3" }, { "pk:b": 50 }, { "pk:b": 100 });
ok(r.data["pk:b"] === "3", "gelöscht auf einem, später geändert auf dem anderen: Änderung bleibt");
// 7) ohne Grundstand (erstes Mal): gleich bleibt gleich, sonst neuer gewinnt pro Angabe
r = M({ "pk:a": J({ x: 1, y: 1 }) }, null, { "pk:a": J({ x: 1, z: 2 }) }, { "pk:a": 10 }, { "pk:a": 20 });
s = JSON.parse(r.data["pk:a"]);
ok(s.x === 1 && s.z === 2 && s.y === 1, "ohne Grundstand: Angaben beider bleiben " + r.data["pk:a"]);
// 8) Zeiten werden mitgeführt, changed zeigt, ob das Gerät etwas Neues bekommt
r = M({ "pk:a": "1" }, { "pk:a": "1" }, { "pk:a": "2" }, { "pk:a": 5 }, { "pk:a": 9 });
ok(r.kt["pk:a"] === 9 && r.lokalNeu.includes("pk:a") && !r.kontoNeu, "Zeiten mitgeführt, Gerät bekommt Neues, Konto nicht");
r = M({ "pk:a": "2" }, { "pk:a": "1" }, { "pk:a": "1" }, { "pk:a": 9 }, { "pk:a": 5 });
ok(r.kontoNeu && !r.lokalNeu.length, "nur dieses Gerät hat Neues: nur hochladen");
// 9) kaputtes JSON: neuere gewinnt, kein Absturz
r = M({ "pk:a": "{kaputt" }, { "pk:a": "{}" }, { "pk:a": J({ b: 1 }) }, { "pk:a": 1 }, { "pk:a": 2 });
ok(r.data["pk:a"] === J({ b: 1 }), "kaputtes JSON: kein Absturz, neuere gewinnt");
// 10) erstes Anmelden nach dem Abmelden: Werte, die die Seite beim Laden selber schreibt, dürfen das Konto nicht überschreiben
r = M({ "pk:aussehen": J({ fb: 1 }), "pk:pdt": J({ d: "2026-12-21", id: "a", res: null }), "pk:pw": J({ p: { k1: ["x", "y"], neuK: ["z"] } }) }, null,
      { "pk:aussehen": J({ fb: 1, hg: "nebelwald", au: "feldbuch" }), "pk:pdt": J({ d: "2026-12-21", id: "a", res: "ok" }), "pk:pw": J({ p: { k1: ["x"] }, docs: { d1: { t: 1 } } }), "pk:lists": J([{ id: "l1", name: "Bäume", ids: ["a"] }]) },
      { "pk:aussehen": 900, "pk:pdt": 900, "pk:pw": 900 }, { "pk:aussehen": 100, "pk:pdt": 100, "pk:pw": 100, "pk:lists": 100 });
const au = JSON.parse(r.data["pk:aussehen"]), pd = JSON.parse(r.data["pk:pdt"]), pw = JSON.parse(r.data["pk:pw"]);
ok(au.hg === "nebelwald" && au.au === "feldbuch", "erstes Anmelden: eigenes Aussehen aus dem Konto bleibt " + r.data["pk:aussehen"]);
ok(pd.res === "ok", "erstes Anmelden: Konto gewinnt bei Widerspruch, auch wenn das Gerät neuer ist " + r.data["pk:pdt"]);
ok(J(pw.p.k1) === J(["x"]) && pw.docs && pw.docs.d1, "erstes Anmelden: Liste im Konto wird nicht mit der Vorgabe vereinigt " + r.data["pk:pw"]);
ok(r.data["pk:lists"] && r.lokalNeu.includes("pk:lists"), "erstes Anmelden: Listen aus dem Konto kommen aufs Gerät");
// 11) erstes Anmelden mit einer Liste, die vor dem Anmelden gemacht wurde: sie kommt ins Konto, die Listen im Konto bleiben
r = M({ "pk:lists": J([{ id: "g1", name: "Vor dem Anmelden", ids: ["q"] }]) }, null, { "pk:lists": J([{ id: "l1", name: "Bäume", ids: ["a"] }]) }, { "pk:lists": 900 }, { "pk:lists": 100 });
const gl = JSON.parse(r.data["pk:lists"]);
ok(gl.length === 2 && gl.some(l => l.id === "g1") && gl.some(l => l.id === "l1") && r.kontoNeu, "erstes Anmelden: Liste vom Gerät kommt dazu, Konto-Listen bleiben " + r.data["pk:lists"]);
// Pflanze des Tages und Rätsel legt die Seite jeden Tag von selbst an: das erste Öffnen am Laptop darf nicht löschen, was am Handy schon gelöst ist
{ const gest = J({ d: "2026-12-21", id: "a", t0: 1, hid: false, res: { ok: true } }), handy = { d: "2026-12-22", id: "b", t0: 1000, hid: false, res: { ok: true, typed: "x" } }, laptop = { d: "2026-12-22", id: "c", t0: 1800, hid: false, res: null };
  const P = (l, r, b, lt, rt) => JSON.parse(M({ "pk:pdt": J(l) }, b === null ? null : { "pk:pdt": b || gest }, { "pk:pdt": J(r) }, { "pk:pdt": lt || 1800 }, { "pk:pdt": rt || 1700 }).data["pk:pdt"]);
  ok(P(laptop, handy).id === "b" && P(laptop, handy).res.ok && P(handy, laptop).id === "b" && P(laptop, handy, null).id === "b", "Pflanze des Tages: am Handy beantwortet bleibt beantwortet, egal welches Gerät zuletzt geöffnet wurde");
  ok(P({ ...laptop, hid: true }, { ...handy, res: null }).id === "b" && P({ ...laptop, hid: true }, { ...handy, res: null }).hid === true, "Pflanze des Tages: noch offen: die zuerst gezeigte gilt, ausgeblendet bleibt ausgeblendet");
  ok(P({ ...handy, d: "2026-12-21" }, laptop, J({ d: "2026-12-20", id: "z" })).d === "2026-12-22", "Pflanze des Tages: der neuere Tag gewinnt");
  const R = (l, r) => JSON.parse(M({ "pk:raetsel": J(l) }, { "pk:raetsel": J({ d: "2026-12-21", t: "ROSA:ROSA", x: "", alt: ["ROSA"], st: { n: 1, w: 1 } }) }, { "pk:raetsel": J(r) }, { "pk:raetsel": 1800 }, { "pk:raetsel": 1700 }).data["pk:raetsel"]);
  let z = R({ d: "2026-12-22", t: "BETULA:", x: "", alt: ["ROSA", "BETULA"], st: { n: 1, w: 1 } }, { d: "2026-12-22", t: "ABIES:PICEA,ABIES", x: "", alt: ["ROSA", "ABIES"], st: { n: 2, w: 2 } });
  ok(z.t === "ABIES:PICEA,ABIES" && z.st.n === 2 && J([...z.alt].sort()) === J(["ABIES", "BETULA", "ROSA"]), "Rätsel: am Handy gelöst bleibt gelöst, mit Statistik " + J(z));
  z = R({ d: "2026-12-22", t: "BETULA:", x: "", alt: [], st: { n: 1 } }, { d: "2026-12-20", t: "ABIES:ABIES", x: "", alt: [], st: { n: 4 } }); ok(z.d === "2026-12-22" && z.st.n === 4, "Rätsel: neuer Tag, aber die höhere Statistik bleibt"); }
{ const R = JSON.parse(M({ "pk:paare": J({ d: 9000, w: 0, n: 3, l: "a" }) }, { "pk:paare": J({ d: 12000, w: 20000, n: 2, l: "" }) }, { "pk:paare": J({ d: 11000, w: 15000, n: 5, l: "b" }) }, { "pk:paare": 1700 }, { "pk:paare": 1800 }).data["pk:paare"]);
  ok(R.d === 9000 && R.w === 15000 && R.n === 5 && R.l === "a", "Paare finden: von beiden Geräten gilt die schnellste Zeit " + J(R)); }
console.log(fails ? fails + " FEHLER" : "ALLE OK"); process.exit(fails ? 1 : 0);
