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
console.log(fails ? fails + " FEHLER" : "ALLE OK"); process.exit(fails ? 1 : 0);
