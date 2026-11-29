# Reserve-Kette und KI-Übersicht (Design)

Stand: 30.11.2026 (Nachtauftrag, unbeaufsichtigt). Josua wollte keine Rückfragen; alle Entscheidungen hier sind meine und unten markiert.

## Wozu
Mehr Gratis-KIs als Reserve für die Foto-Prüfung und das Angaben-Ausfüllen, und eine Seite, die alles zeigt, was im Hintergrund läuft:
wer bereit ist, wie viel heute schon gebraucht wurde und wie viele Fotos es heute noch reicht.

## Ziele
- Reserve-Kette: Cloudflare → Groq → Mistral → (GitHub Models) → Z.ai → OVHcloud → Cohere. Fehlt ein Schlüssel: überspringen.
- Jede KI hat ihre eigene Pause (429, Tages-/Monatslimit, falscher Schlüssel, Modell weg) und höchstens so viele gleichzeitige Anfragen, wie sie erlaubt.
- Rate-Limit-Header (`x-ratelimit-*`, `ratelimit*`) jeder Antwort speichern; verbrauchte Tokens mitzählen.
- `/api/fotos-stand` wird die «KI-Übersicht»: alles mit Zahlen, Einheiten umgerechnet («reicht heute noch für ca. X Fotos ≈ Y Pflanzen»).
- «Selber testen» (Formular ohne Skript, höchstens 20 Tests pro Tag, nur gleiche Herkunft) und «So richtest du die Schlüssel ein».

## Nicht-Ziele / Anti-Ziele
- Keine bezahlten Dienste, kein OpenRouter, kein Hugging Face, kein Gemini, keine Dienste mit nur einmaligem Startguthaben.
- Nichts, das die Gratis-Grenzen von Durable Objects sprengt: keine COUNT(*)-Abfragen pro Aufruf, Zählungen gedrosselt,
  pro KI-Aufruf höchstens 2 geschriebene Zeilen, Verlauf in einer Zeile (14 Tage).
- Die Jury (Cloudflare) bleibt unverändert die erste Wahl.

## Recherche (29.11.2026) und Wahl der 3 neuen KIs
- **GitHub Models**: am 30.07.2026 vollständig eingestellt (GitHub-Changelog). Wird nicht mehr angefragt, auf der Übersicht als «eingestellt» gezeigt.
- **Mistral** (Experiment / Free mode): gratis mit bestätigter Handynummer, ohne Karte; Limits nur im Konto sichtbar (ca. 1 Anfrage/Sekunde).
  Modell `mistral-small-latest` (versteht Bilder). Anfragen dürfen von Mistral zum Training verwendet werden (nur öffentliche Pflanzenfotos → ok).
- **Gewählt 1: Z.ai `glm-4.6v-flash`** (Bild) / `glm-4.7-flash` (Text): dauerhaft gratis («Free»), ohne Karte, internationale Plattform api.z.ai.
  Limits nicht veröffentlicht (Gemeinschaft: ca. 1 gleichzeitig, ca. 1000/Tag) → höchstens 1 gleichzeitig.
- **Gewählt 2: OVHcloud AI Endpoints** (Europa): anonym ohne Schlüssel und ohne Konto, 2 Anfragen pro Minute pro IP und Modell (offizielle Doku 10.11.2026).
  Modell `Qwen3.8-27B` (Bild und Text; dieselbe Qwen-Familie wie in der Jury). Ein Schlüssel wird bewusst NICHT verwendet (mit Schlüssel kostet es).
- **Gewählt 3: Cohere** Trial-Schlüssel: gratis, ohne Karte, 1000 Aufrufe pro Monat, 20 pro Minute, `command-a-vision-07-2025`, nicht-kommerziell (Lernseite → ok).
  Als letzte Reserve, weil das Monatskontingent klein ist.
- Verworfen: Cerebras (nur noch 5-$-Startguthaben), SambaNova (kein Gratis-Bildmodell gefunden), NVIDIA NIM (40/min, aber laut Bedingungen nur zum Ausprobieren,
  Gratis-Dauer nicht zugesichert), Google/OpenRouter/Hugging Face (ausgeschlossen).

## Zahlen: wie gerechnet wird (meine Entscheidungen)
- Cloudflare gibt keine Neuronen zurück. Jeder Aufruf zählt «Einheiten» (Clef 1, Llama Scout 1, Qwen 1,5, Angaben 6, Prüfen 8).
  Neuronen = Einheiten × Faktor. Faktor zuerst geschätzt (35 Neuronen pro Einheit, ≈ 40 pro Foto), danach gemessen:
  wird das Tageslimit erreicht, ist Faktor = 10'000 / Einheiten an diesem Tag (gleitender Mittelwert).
- Andere KIs: übrig aus den Headern (Anfragen/Tokens), sonst aus eigenen Zählern und bekannten Grenzen (Groq 1000 Anfragen + 200'000 Tokens/Tag,
  Cohere 1000/Monat, Z.ai ca. 1000/Tag geschätzt, OVH 2/min bis Mitternacht). Tokens pro Foto gemessen (Durchschnitt), sonst 2300.
- Fotos pro Pflanze = gemessene Fotos im Gedächtnis / fertige Pflanzen (sonst 12). Ein Mal Angaben ausfüllen = ca. 6 Foto-Einheiten bei Cloudflare.
- Alles Geschätzte heisst «ca.».

## Selber testen
Formular (POST, gleiche Herkunft) auf der Übersicht, kein Skript. Testfoto = ein kürzlich von der Jury geprüftes Foto (gemerkt, höchstens 8),
Testtext = «Wie heisst Acer campestre auf Deutsch?» (erwartet Feldahorn). Höchstens 20 Tests pro Tag und einer pro 15 Sekunden.
