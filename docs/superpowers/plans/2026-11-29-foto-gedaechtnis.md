# Foto-Gedächtnis und Nachtschicht – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Jedes Internet-Foto wird nur einmal für alle Seiten geprüft, übriges Tageskontingent wird nachts für alle Pflanzen beider Listen gebraucht, Groq springt ein, wenn Cloudflare leer ist.

**Architecture:** Ein SQLite-Durable-Object `FotoGedaechtnis` im Worker `josua-eicher` hält alle Urteile, die Warteschlange und den Kontingent-Stand und führt alle Foto-Prüfungen aus (Cloudflare-Jury, dann Groq). Nurias Worker bindet dieselbe Klasse per `script_name`. Ein Cron im Worker `josua-eicher` schlägt Pflanzen nach (dieselben Funktionen wie die Seite) und lässt das Durable Object nachts die Warteschlange abarbeiten.

**Tech Stack:** Cloudflare Workers (ES-Module, Workers AI, Durable Objects SQLite, Cron), Groq OpenAI-kompatible API, Python-Generator `werkzeug/ai_worker.py`, Node 22 (`node:sqlite`) und Miniflare 4 für Tests, Playwright für Seitentests.

**Spec:** `docs/superpowers/specs/2026-11-29-foto-gedaechtnis-design.md`

## Global Constraints
- Nur Gratis-Stufen. Kein Schlüssel im Chat. Groq-Schlüssel nur als Cloudflare-Secret `GROQ_API_KEY` am Worker `josua-eicher`.
- Durable Object: Klasse `FotoGedaechtnis`, Binding `FOTOS`, Instanz `idFromName("alle")`, Migration `{"tag":"v1","new_sqlite_classes":["FotoGedaechtnis"]}` nur bei `josua-eicher`; Nuria: `"script_name":"josua-eicher"`.
- Crons nur bei `josua-eicher`: `"* 20-23 * * *"` (Nacht: prüfen) und `"*/15 5-19 * * *"` (Tag: nur nachschlagen). Zeiten UTC.
- Groq: `https://api.groq.com/openai/v1/chat/completions`, Modell `qwen/qwen3.8-27b`, `reasoning_effort:"none"`, `reasoning_format:"hidden"`, `temperature:0`, `max_completion_tokens:20`.
- Jury unverändert (Clef → bei Unsicherheit unter 0.3 Scout → bei Uneinigkeit Qwen, Mehrheit). Urteils-Version `v=5`.
- Höchstens 12 URLs pro `/api/fotos-pruefen`, 40 pro `/api/fotos-gemerkt`; Bildquellen nur `IMG_HOSTS`.
- Warteschlange höchstens 3000 Einträge; über Klicks höchstens 2000 neue pro UTC-Tag. Nacht-Takt: bis 4 Fotos; nachschlagen nur, wenn weniger als 8 offen.
- «Leer für heute» nur bei `/4006|daily|neuron/i`; andere Limit-Fehler (`/limit|quota|429|capacity|3040/i`) = 5 Minuten Pause.
- Herkunftsprüfung bleibt für alle `/api/*`, ausser `/api/fotos-gemerkt` (nur lesen, CORS `*`) und `GET /api/fotos-stand`.
- Alle 4 Seiten aus `/root/pf/index.html` (Kopie `werkzeug/quelle.html`) über `werkzeug/bauen.sh`. Sichtbarer Text: Deutsch, Schweizer Schreibweise.
- Deploy-Reihenfolge: `josua-eicher` pushen und Build-Erfolg abwarten, erst dann `nuria-willi`.

## Review Focus
1. Kurzer Cloudflare-Fehler (3040 «capacity», Netzwerk) darf den Tag nicht als leer markieren → nur 5 Min. Pause (Test in Task 2).
2. Klick, wenn alles leer ist → Seite zeigt trotzdem Fotos (ungeprüfte aus sicheren Quellen), nie leere Reihen (Test in Task 5).
3. Dieselbe URL zweimal in einer Anfrage oder in parallelen Anfragen → wird nur einmal geprüft und gezählt (Test in Task 2).
4. Kaputtes Bild in der Warteschlange (404) → blockiert die Nacht nicht; nach 3 Versuchen «unklar» (Test in Task 3).
5. Durable Object nicht erreichbar (z. B. Nuria vor Josua deployt) → `/api/fotos-pruefen` 502, Seite zeigt ungeprüfte Reserve (Test in Task 4).

---

### Task 1: Nachschlage-Code teilbar machen (Seite, ohne Verhaltensänderung)

**Files:**
- Modify: `/root/pf/index.html` (Bereich `wkWho` … `wkLookup`, ca. Zeilen 1523–1643)
- Test: `werkzeug/test/t_wkcands.mjs`

**Interfaces:**
- Produces: Block `/*WK-LOOKUP*/ … /*/WK-LOOKUP*/` mit `wkWho, wkOkLic, WK_BAD, WK_KW, wkKindOf, CM, cmBig, cmItems, wkData, wkCats, PN_DS, PN_ORG, wkPlantnet, INAT, INAT_LIC, inPhoto, wkInatFlower, wkOpenverse, wkCommons, wkCands`. Ausserhalb bleiben `wkStrip`, `wkJson`, `fold` (Server hat eigene).
- Produces: `async function wkCands(la) -> {wd:{cat,img,wiki}, pool:{pflanze,blatt,bluete}, cand:Array<{u,b,a,l,d,s,k,z?,t?}>}`; `cand` = je Reihe in `WK_KINDS`-Reihenfolge `pool[k].slice(0,WK_CHECK)`, ohne doppelte URLs. Braucht `WK_N`, `WK_CHECK`, `WK_KINDS` (bleiben ausserhalb, Server definiert sie selbst).
- `wkLookup(la,typ)` ruft `wkCands` und macht danach genau dasselbe wie heute.

- [ ] **Step 1: Test schreiben** `t_wkcands.mjs`: lädt den Block aus `werkzeug/quelle.html`, definiert `fold`, `wkStrip` (Regex), `wkJson` (Antworten aus Fixtures für Wikidata, Commons-Unterordner, GBIF/Pl@ntNet, iNat, Openverse), `WK_N=3, WK_CHECK=10, WK_KINDS`. Prüft:
  - `cand.filter(x=>x.k==="blatt").length <= 10` und Reihenfolge Ordner-Fotos vor Pl@ntNet-Fotos.
  - Hauptbild von Wikidata steht in seiner Reihe an erster Stelle mit `s==="Wikipedia"`.
  - Keine URL doppelt in `cand`.
  - Openverse/Commons-Suche wird nur für Reihen mit weniger als 6 Fotos abgefragt (Aufruf-Zähler).
- [ ] **Step 2: Test laufen lassen** → schlägt fehl (`wkCands` fehlt).
- [ ] **Step 3: Umsetzen:** Marker setzen, `wkCands` aus `wkLookup` herauslösen.
- [ ] **Step 4: Test grün;** dazu `python3 werkzeug/test/t_neu.py` nach dem Bauen (Task 6) unverändert grün.
- [ ] **Step 5: Commit** (`werkzeug/quelle.html`, Test).

### Task 2: Durable Object `FotoGedaechtnis` – Gedächtnis, Jury, Groq

**Files:**
- Modify: `werkzeug/ai_worker.py` (Worker-Vorlage: `import { DurableObject } from "cloudflare:workers"`, Klasse, Groq; `cget/cput/pget/pput` und `CKEY/PKEY` entfernen)
- Test: `werkzeug/test/t_gedaechtnis.mjs` (+ Hilfsdatei `werkzeug/test/do_shim.mjs`: SQL-Ersatz über `node:sqlite` mit `exec(sql,...p)` → `{toArray(), one(), [Symbol.iterator]}`)

**Interfaces:**
- Consumes: `judge(env, la, typ, img) -> {k,q,n}`, `getImg(u) -> dataURL|null`, `IMG_HOSTS`, `qText(la,typ)`, `wkWord(t)` (alle schon im Worker).
- Produces (RPC-Methoden):
  - `pruefen({la, typ, u}) -> {k:(string|null)[], q:(number|null)[], n2:number, hit:number, offen:number}`
  - `holen(u:string[]) -> {k:(string|null)[], q:(number|null)[]}` (nur Gedächtnis, keine KI)
  - `waehlen({la, items:[{k,u:[2..3]}]}) -> {b:number[], s:number[][]}`; ohne jede Note wegen Kontingent → `{limit:true}`
  - `stand() -> {fotos, unklar, offen, pflanzen:{fertig,total}, heute:{d,cf,groq,nacht,neuOffen}, cfLeer:boolean, groqPause:number}`
- Produces (Modul): `istTagesLimit(e)`, `istKurzLimit(e)`, `async groqJudge(env, la, typ, img) -> "pflanze"|"blatt"|"bluete"|"x"|null` (wirft `{pauseMs}` bei 429: `retry-after`-Sekunden, mind. 60 000; Text mit «per day/TPD/RPD» → mind. 3 600 000, höchstens 21 600 000).
- Tabellen: `foto(u PK, k, q, von, v, t)`, `offen(u PK, la, typ, prio, n, t)` + Index `(prio,t)`, `pflanze(la PK, n, fertig, t)`, `wahl(k, u, s, t, PK(k,u))`, `stand(name PK, wert)`.

- [ ] **Step 1: Tests schreiben** (`t_gedaechtnis.mjs`, Mock-`env.AI.run`, Mock-`fetch` für Bilder und Groq):
  - Clef sicher → `pruefen` gibt `k[0]==="blatt"`, `q[0]===3.2`; zweiter Aufruf gleiche URL: keine KI, `hit===1`.
  - Gleiche URL zweimal in derselben Liste → KI nur einmal gerufen, beide Plätze gleich.
  - Fehler `"4006: you have used up your daily free allocation of 10,000 neurons"` → `stand().cfLeer===true`; ohne `GROQ_API_KEY` landet das Foto in `offen` (`offen===1`, `k[0]===null`), weitere Fotos rufen Clef nicht mehr.
  - Fehler `"3040: Capacity temporarily exceeded"` → `cfLeer===false`, Foto offen, 5 Min. keine Cloudflare-Aufrufe.
  - Cloudflare leer + `GROQ_API_KEY` → Groq-Anfrage mit `model==="qwen/qwen3.8-27b"`, `reasoning_effort==="none"`, Bild als `data:`-URL; Antwort `"LEAF"` → `k==="blatt"`, `q===null`, `von==="groq"`.
  - Groq 429 mit `retry-after: 30` und «tokens per minute» → Pause 60 s; mit «tokens per day (TPD)» → Pause ≥ 1 h; Foto offen.
  - Groq-Antwort mit `<think>FLOWER</think>LEAF` → `blatt`.
  - Fremde Bildquelle → `k===null`, nicht offen.
  - `waehlen`: Noten werden gemerkt; zweiter Aufruf ohne KI, gleiches `b`.
  - `holen` liefert nur Gemerktes.
- [ ] **Step 2: Tests laufen lassen** → Fehler (Klasse fehlt).
- [ ] **Step 3: Umsetzen** in der Vorlage von `ai_worker.py`; `pruefen` prüft neue Fotos zu fünft parallel wie heute; jedes Urteil `INSERT OR REPLACE INTO foto`, dabei `DELETE FROM offen WHERE u=?`; Zähler in `stand.heute` (UTC-Datum `new Date().toISOString().slice(0,10)`).
- [ ] **Step 4: Tests grün:** `node werkzeug/test/t_gedaechtnis.mjs` → `ALLE OK`.
- [ ] **Step 5: Commit.**

### Task 3: Nachtschicht und Nachschlagen auf dem Server

**Files:**
- Modify: `werkzeug/ai_worker.py` (Liste aller Pflanzen, Server-Versionen von `fold`, `wkStrip`, `wkJson`, Block `WK-LOOKUP` übernehmen, `scheduled`-Handler, DO-Methoden)
- Modify: `werkzeug/bauen.sh` (erst beide Seiten bauen, dann `ai_worker.py josua-eicher <Nuria-index.html>` und `ai_worker.py nuria-willi`)
- Test: `werkzeug/test/t_nacht.mjs`

**Interfaces:**
- Consumes: `wkCands(la)` (Task 1), `pruefen`/Tabellen (Task 2).
- Produces:
  - `const LISTE=[{la,typ}]` im Worker `josua-eicher` (alle Pflanzen beider Seiten, ohne doppelte Namen; zuerst die gemeinsamen, dann abwechselnd); bei `nuria-willi` `[]`.
  - DO `arbeit(nacht:boolean) -> {art:"suchen",la,typ,wieder:boolean} | {art:"pruefen"} | {art:"ruhe"}` (zählt den Versuch der Pflanze vor dem Nachschlagen; Pflanzen mit 3 Fehlversuchen werden übersprungen; nachts «pruefen», wenn ≥ 8 offen und ein Kontingent frei ist; sonst neue Pflanze suchen, sonst nachts die am längsten nicht geprüfte Pflanze mit letzter Suche vor über 30 Tagen, `wieder:true`).
  - DO `vormerkenPflanze(la, typ, cand, wieder) -> {neu:number}` (erlaubte URLs; `wieder=false`: nur unbekannte, Priorität 1; `wieder=true`: alle, Priorität 2; setzt `pflanze.fertig=1, t=jetzt`).
  - DO `schicht() -> {geprueft:number, offen:number}` (bis 4 Fotos, Priorität 0 vor 1, älteste zuerst; Bild nicht ladbar → `n+1`, bei 3 als `k=NULL, von='unklar'` merken).
  - Worker `scheduled(controller, env, ctx)`: Nacht = `controller.cron==="* 20-23 * * *"`.
  - Server-`wkJson(u)`: `fetch` mit `user-agent: "Pflanzenkenntnisse-Lernseite/1.0 (https://josua-eicher.pflanzenwerk.workers.dev)"`.
- [ ] **Step 1: Tests schreiben** (`t_nacht.mjs`): Wiederholung: alle Pflanzen gesucht, eine vor 31 Tagen → nachts `suchen` mit `wieder:true`, ihre gemerkten Fotos kommen mit Priorität 2 in die Warteschlange und werden neu beurteilt; neue Pflanze kommt vor Wiederholung. Tag-Takt mit leerer Warteschlange → `suchen` erste Pflanze der Liste, danach `offen > 0`; Nacht-Takt prüft höchstens 4; Bild 404 dreimal → `unklar`, nicht mehr offen; Pflanze, deren Nachschlagen 3-mal abbricht, wird übersprungen; Cloudflare leer ohne Groq → `ruhe`, keine KI.
- [ ] **Step 2: Laufen lassen** → Fehler.
- [ ] **Step 3: Umsetzen** (Liste in `ai_worker.py` aus beiden `BASE` bauen; `bauen.sh` umstellen).
- [ ] **Step 4: Tests grün.**
- [ ] **Step 5: Commit.**

### Task 4: Endpunkte, Konfiguration, Miniflare-Test

**Files:**
- Modify: `werkzeug/ai_worker.py` (Routen, `wrangler.jsonc` je Name, `.assetsignore` + `docs`)
- Test: `werkzeug/test/mf/t_mf.mjs` (Miniflare mit zwei Workern + KI-Ersatz als RPC-Dienst + `outboundService` für Bilder)

**Interfaces:**
- `POST /api/fotos-pruefen` → `FOTOS.pruefen(body)`; `POST /api/fotos-waehlen` → `FOTOS.waehlen(body)` (Antwort `{limit:true}` → 429 «Tageslimit» wie heute).
- `POST|OPTIONS /api/fotos-gemerkt` (Body JSON, auch als `text/plain`) → `FOTOS.holen(u.slice(0,40))`, Header `access-control-allow-origin: *`.
- `GET /api/fotos-stand` → `FOTOS.stand()`.
- DO-Fehler → 502.
- [ ] **Step 1: Test schreiben:** Klick über Nuria-Worker wird gemerkt und über Josua-`/api/fotos-gemerkt` (fremde Origin) gelesen; `fremde origin` bei `/api/fotos-pruefen` → 403; Cron-Auslösung arbeitet die Warteschlange ab; ohne DO-Binding → 502.
- [ ] **Step 2:** `npx wrangler@4 deploy --dry-run --outdir /tmp/dry` in beiden Repos ohne Fehler (prüft Konfiguration und Bündeln).
- [ ] **Step 3: Umsetzen.**
- [ ] **Step 4: Tests grün** (`node werkzeug/test/mf/t_mf.mjs`, Dry-Runs, `t_jury.mjs`/`test_worker.mjs`/`t_chk.mjs` angepasst).
- [ ] **Step 5: Commit.**

### Task 5: Seite – Teil-Ergebnisse und Gedächtnis für Claude-Seiten

**Files:**
- Modify: `/root/pf/index.html` (`wkVerify`, `wkLookup`)
- Test: `werkzeug/test/t_gedaechtnis_seite.py` (Playwright, alle 4 Seiten)

**Interfaces:**
- `wkVerify` gibt Array `ks` mit `ks.q` und neu `ks.offen` (Summe); sind alle `null` → `null`.
- `wkLookup`: `ks.offen>0` → nur 1 Tag merken; Reihen mit weniger als `WK_N` geprüften Fotos mit offenen Kandidaten aus sicheren Quellen (`z`) auffüllen.
- Claude-Seiten: `const PK_MEM="https://josua-eicher.pflanzenwerk.workers.dev/api/fotos-gemerkt"`; zuerst dort fragen (`content-type: text/plain`), nur Unbekanntes an `SAMPLE`.
- [ ] **Step 1: Test schreiben:** öffentliche Seite, `/api/fotos-pruefen` liefert halb `null` mit `offen` → WK-Eintrag `t` ≈ 1 Tag, jede Reihe zeigt Fotos; alles `null` → ungeprüfte Reserve; Claude-Seite: `PK_MEM` kennt 2 von 3 Fotos → `SAMPLE` bekommt nur 1 Bild.
- [ ] **Step 2: Laufen lassen** → Fehler.
- [ ] **Step 3: Umsetzen.**
- [ ] **Step 4: Tests grün** plus `t_neu.py`, `t_pdt.py`, `merk/t1.py`, `merk/t2.py`, `audit2/axe_scan.py`.
- [ ] **Step 5: Commit.**

### Task 6: Bauen, ausliefern, live prüfen
- [ ] Bauen: `bash werkzeug/bauen.sh /home/claude/https-nuria-willi-pflanzenwerk /home/claude/out/josua_claude.html`; alle Tests aus Task 1–5 grün.
- [ ] `sw.js` erhöhen (Josua v52→v53, Nuria v53→v54); Josua committen, pushen, Check-Run «success» abwarten; dann Nuria.
- [ ] Beide Claude-Artifacts mit `publish_files` veröffentlichen.
- [ ] Live über den eingebauten Browser: `GET /api/fotos-stand` auf beiden Seiten antwortet; eine Pflanze öffnen → `fotos` steigt; zweites Öffnen auf der anderen Seite → keine neue Prüfung (`hit`).
- [ ] Josua kurz erklären: was neu ist, wo er den Fortschritt sieht, wie er den Groq-Schlüssel einträgt (nur Cloudflare, Secret `GROQ_API_KEY` am Worker `josua-eicher`).
