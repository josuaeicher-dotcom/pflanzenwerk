# Foto-Gedächtnis und Nachtschicht (Design)

Stand: 29.11.2026, von Josua freigegeben («nur 1 und 2 und das mit Groq»).

## Wozu
Die KI-Prüfung der Internet-Fotos (Ganze Pflanze / Blatt / Blüte) reicht heute für etwa 20 Pflanzen pro Tag.
Es gibt zwei Seiten (Josua, Nuria) und später vielleicht mehr Leute. Ziel: das Gratis-Kontingent maximal ausnutzen,
damit das Tageslimit praktisch keine Rolle mehr spielt.

## Ziele
- Jedes Foto wird nur einmal geprüft: für alle Seiten (öffentlich und Claude), alle Geräte, alle künftigen Nutzer.
- Was vom Cloudflare-Tageskontingent übrig bleibt, wird jeden Abend (21–1 Uhr Schweizer Winterzeit = 20–24 Uhr UTC)
  für noch nicht geprüfte Pflanzen beider Listen gebraucht.
- Wenn Cloudflare leer ist, springt Groq ein (nur wenn ein Schlüssel eingetragen ist).

## Nicht-Ziele
- Beim Anklicken weniger Fotos prüfen (Josua: nein).
- Pl@ntNet (Josua: nein). Gemini: Googles Gratis-Version ist für Nutzer in der Schweiz nicht erlaubt.
- Bezahlte Dienste. Schlüssel im Chat.

## Anti-Ziele
- Schlechtere Foto-Zuordnung als heute (die Jury bleibt gleich; Groq nutzt dasselbe Qwen-Modell wie die Jury).
- Eine Seite, die wegen des neuen Gedächtnisses kaputt geht: fällt es aus, zeigt die Seite wie heute ungeprüfte Fotos aus sicheren Quellen.

## Rahmen
- Cloudflare Workers Free: 10 000 Neuronen pro Tag für alle Modelle und beide Seiten zusammen (Neustart 00:00 UTC),
  10 ms CPU pro Aufruf, 5 Cron-Trigger pro Konto, 100 000 Anfragen pro Tag.
- Durable Objects mit SQLite sind auf Free erlaubt (100 000 Anfragen, 100 000 geschriebene Zeilen pro Tag, 5 GB).
- Groq Free (qwen/qwen3.8-27b): 1000 Anfragen, 200 000 Tokens pro Tag, 8000 Tokens pro Minute; jedes Bild zählt 2048 Tokens
  → etwa 80 Fotos pro Tag, etwa 3 pro Minute.
- Deploy über Workers Builds (GitHub-Push). Der Sandbox kann workers.dev nicht erreichen; Prüfen live über den eingebauten Browser.

## Ansätze
1. Nur weitere KIs anhängen: braucht Konten, verschwendet weiter (jedes Gerät prüft neu), wächst nur mit der Zahl der KIs.
2. Gemeinsames Gedächtnis + Nachtschicht: keine Konten nötig, braucht das Kontingent jeden Tag ganz auf, jedes Foto nur einmal.
3. Wie 2, plus Zusatz-KI als Reserve. **Gewählt: 3 mit Groq als einziger Zusatz-KI.**

## Wie (entschieden)
- **Gedächtnis:** Durable Object `FotoGedaechtnis` (SQLite) im Worker `josua-eicher`, eine Instanz («alle»).
  Nurias Worker bindet dieselbe Klasse über `script_name: "josua-eicher"`. Alle Foto-Prüfungen laufen im Durable Object,
  darum braucht nur `josua-eicher` den Groq-Schlüssel (Secret `GROQ_API_KEY`).
- **Tabellen:** `foto` (Urteil pro Foto-URL: Art, Note, welche KI, Zeit), `offen` (Warteschlange mit Pflanze, Priorität, Versuche),
  `pflanze` (Suche erledigt / Versuche), `wahl` (Karteikarten-Noten), `stand` (Kontingent leer, Zähler).
- **/api/fotos-pruefen:** bekannte Fotos sofort aus dem Gedächtnis; neue werden geprüft (Cloudflare-Jury, dann Groq);
  ist alles leer, kommen sie in die Warteschlange (Priorität 0 = jemand hat die Pflanze geöffnet). Antwort zusätzlich `offen`.
- **Nachtschicht:** Cron `* 20-23 * * *` (jede Minute, 20–24 Uhr UTC): bis 4 Fotos aus der Warteschlange prüfen;
  ist die Warteschlange kurz, eine Pflanze aus der gemeinsamen Liste nachschlagen. Cron `*/15 5-19 * * *`: tagsüber nur nachschlagen
  (kostet keine KI). Liste = alle Pflanzen beider Seiten (beim Bauen in worker.js geschrieben).
- **Nachschlagen auf dem Server:** dieselben Funktionen wie auf der Seite (aus quelle.html über Marker übernommen),
  nur `wkJson` (mit User-Agent), `wkStrip` (ohne DOM) und `fold` eigen.
- **Seite:** Teil-Ergebnis (`offen` > 0) nur 1 Tag merken, dann neu holen; Reihen mit zu wenig geprüften Fotos wie heute mit
  ungeprüften Fotos aus sicheren Quellen auffüllen. Alles offen → wie heute beim Tageslimit.
- **Claude-Seiten:** fragen zuerst `/api/fotos-gemerkt` (nur lesen, CORS), schicken nur Unbekanntes an Claude.
- **Karteikarten-Wahl:** Noten im Gedächtnis statt im Cache.
- **/api/fotos-stand:** Zahlen (geprüft, offen, Pflanzen fertig, heute pro KI, Kontingent leer).

## Meine Entscheidungen (zum Prüfen)
- Kontingent gilt als «leer für heute» nur beim Tageslimit-Fehler (4006 / daily / neurons); andere Limit-Fehler pausieren 5 Minuten.
- Groq: `reasoning_effort: "none"`, `reasoning_format: "hidden"`; 429 → Pause laut `retry-after` (mind. 1 Min., Tageslimit bis 6 Std.).
- Fotos, die 3-mal nicht geladen werden können, werden als «unklar» gemerkt und nicht mehr gezeigt.
- Kaputte Nachschlage-Versuche (z. B. CPU-Limit) zählen; nach 3 Versuchen wird die Pflanze übersprungen (beim Anklicken trotzdem geprüft).
- Warteschlange höchstens 3000 Einträge; über Klicks höchstens 2000 neue pro Tag.
- Alte Cache-API-Speicher fallen weg.

## Offen für den Bau
- Reihenfolge Deploy: zuerst `josua-eicher` (Klasse + Migration), danach `nuria-willi`.
- Test: Node-Tests mit SQLite-Ersatz, dazu ein Miniflare-Test (echtes workerd: Durable Object, RPC, Cron, zweiter Worker mit script_name).

## Nachtrag (29.11.2026, 18:45–18:55, von Josua entschieden)
- **Immer weiter prüfen:** Neue Pflanzen haben Vorrang. Ist nichts Neues da, prüft die Nachtschicht die alten Pflanzen wieder:
  die am längsten nicht geprüfte zuerst, frühestens 30 Tage nach der letzten Prüfung. Dabei wird die Pflanze neu nachgeschlagen
  (neue Fotos kommen dazu) und jedes ihrer Fotos neu beurteilt.
  Reihenfolge in der Warteschlange: 0 = jemand hat die Pflanze geöffnet, 1 = neue Pflanze, 2 = Wiederholung.
- **Claude-Seiten schreiben nichts ins Gedächtnis.** Die Jury ist an 54 Handfotos gemessen (51–52 richtig), Claude nicht.
  Claude-Seiten lesen zuerst aus dem Gedächtnis und fragen Claude nur bei Fotos, die noch niemand geprüft hat.
- Josua hat auf den Claude-Seiten Fehler bemerkt (noch unklar welche) → nach dem Bau im Browser anschauen.
- **Korrektur (19:05):** Claude-Seiten dürfen keine fremden Hosts abfragen und keine fremden Bilder laden (Artifact-Regeln).
  Darum: kein Lesen aus dem Gedächtnis auf Claude-Seiten; dort statt «Fotos aus dem Internet» ein Hinweis mit Link zur öffentlichen Seite;
  Karteikarten auf Claude-Seiten nur mit eigenen Fotos. `/api/fotos-gemerkt` entfällt.
