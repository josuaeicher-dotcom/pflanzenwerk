# Neue KIs einschalten

Stand: 3. Dezember 2026

Die Seite hat drei neue KIs schon eingebaut, die Fotos anschauen können: zwei gratis und eine bezahlte. Es fehlt nur noch der Schlüssel. Sobald er in Cloudflare steht, springt die KI von selbst ein. Am Code muss nichts mehr geändert werden.

## Schlüssel eintragen (für alle KIs gleich)

1. [dash.cloudflare.com](https://dash.cloudflare.com) öffnen.
2. Workers & Pages → **josua-eicher** → Settings → Variables and Secrets → «+ Add».
3. Typ **Secret** wählen.
4. Den Namen **genau so** eingeben, wie er unten steht. Gross- und Kleinschreibung zählt.
5. Als Wert den kopierten Schlüssel einfügen und «Deploy» drücken.

Nur bei **josua-eicher** eintragen. Nurias Seite benutzt dieselben KIs über das gemeinsame Foto-Gedächtnis.

Danach auf der [KI-Übersicht](https://josua-eicher.pflanzenwerk.workers.dev/api/fotos-stand) unter «Selber testen» die KI wählen, «Testfoto» anklicken und «Test starten» drücken.

## 1. Moondream

- **Was sie kann:** Ein Modell nur für Bilder. Es beantwortet Fragen zu einem Foto. Texte (Angaben ausfüllen) kann es nicht.
- **Gratis:** Der Gratis-Plan gibt jeden Monat 5 $ Guthaben. Das erneuert sich jeden Monat. Erlaubt sind 2 Anfragen pro Sekunde, eine Kreditkarte ist nicht nötig. Quelle: [moondream.ai/pricing](https://moondream.ai/pricing), [docs.moondream.ai/rate-limits](https://docs.moondream.ai/rate-limits)
- **Anmelden:** [moondream.ai](https://moondream.ai/) → «Start free» → mit E-Mail anmelden.
- **Schlüssel:** In der Cloud-Konsole «API Keys» öffnen, einen neuen Schlüssel erstellen und kopieren.
- **Secret-Name:** `MOONDREAM_API_KEY`

## 2. CheapLLM

- **Was sie kann:** Gibt Zugang zum Modell DeepSeek V4.1 Flash, das Fotos und Text versteht.
- **Gratis:** Laut Doku gibt es eine dauerhafte Gratis-Stufe ohne Kreditkarte: mindestens 5000 Eingabe- und 1000 Ausgabe-Tokens pro Stunde. Das reicht für etwa 3 Fotos pro Stunde. Das ist wenig, aber es läuft rund um die Uhr. Quelle: [cheapllm.shop/docs#free-tier](https://cheapllm.shop/docs#free-tier)
- **Achtung:** Oben auf der Seite steht, dass es ab 9. Dezember 2026 Preise gibt. Ob die Gratis-Stufe bleibt, ist nicht ganz sicher. Wenn nicht, zeigt die KI-Übersicht das an («Gratis-Plan nicht aktiv» oder ein Limit).
- **Anmelden:** [cheapllm.shop/signup](https://cheapllm.shop/signup) mit E-Mail.
- **Schlüssel:** Im [Dashboard](https://cheapllm.shop/dashboard) einen neuen Schlüssel erstellen. Er beginnt mit `sk-cheap-`.
- **Secret-Name:** `CHEAPLLM_API_KEY`

## 3. Gemini (bezahlt, mit Guthaben)

- **Was sie kann:** Google Gemini 2.5 Flash-Lite. Versteht Fotos und Text zuverlässig. Sie ist die günstigste gute KI mit Guthaben.
- **Kosten:** etwa 0.10 $ pro 1 Million Eingabe-Tokens. Ein Foto braucht etwa 260 bis 420 Tokens, also etwa 0.00005 $ pro Foto. **10 $ reichen für etwa 200'000 Fotos.** Das ist eine Schätzung. Quelle: [ai.google.dev/pricing](https://ai.google.dev/gemini-api/docs/pricing)
- **Wie sie eingesetzt wird:** Gemini kommt erst nach den Gratis-KIs dran. Gemini bestätigt eine Stimme oder entscheidet allein, wenn sonst keine KI frei ist. Nach jeder Anfrage macht Gemini 15 Sekunden Pause, und höchstens 700 Fotos pro Tag (ca. 0.10 $). So reichen 10 $ ungefähr 3 Monate.
- **Anmelden und Guthaben laden:**
  1. [aistudio.google.com](https://aistudio.google.com/) mit einem Google-Konto öffnen.
  2. Links «Get API key» → «Create API key». Den Schlüssel kopieren.
  3. Bei «Billing» die Abrechnung einrichten und Guthaben laden (zum Beispiel 10 $, wenn Vorauszahlung angeboten wird).
  4. In der [Google Cloud Console](https://console.cloud.google.com/billing) unter «Budgets & alerts» ein Budget von 10 $ setzen. So merkst du sofort, wenn mehr gebraucht wird.
- **Secret-Name:** `GEMINI_API_KEY`
- **Freiwillig:** Ein zweites Secret `GEMINI_GUTHABEN` mit dem geladenen Betrag in Dollar (zum Beispiel `10`). Die KI-Übersicht rechnet damit aus, wie viele Fotos das Guthaben noch reicht. Ohne dieses Secret rechnet sie mit 10 $.

## So arbeiten die KIs zusammen

- Ein Foto gilt erst, wenn zwei KIs dasselbe sagen. Sind sie uneinig, entscheidet eine dritte.
- Ist nur eine KI frei, wird ihre Stimme beim Foto gespeichert. Beim nächsten Versuch reicht dann eine zweite KI, die dasselbe sagt. So geht keine Antwort verloren.
- Die **Tagesprüfung** schaut tagsüber jede Minute, ob Fotos warten, und prüft sie, sobald irgendeine KI wieder frei ist. Eine KI wie CheapLLM, die nur 3 Fotos pro Stunde kann, wird so voll ausgenutzt.
- Die **Nachtschicht** prüft nachts weiter.
- Gemini springt nur ein, wenn sonst keine KI frei ist.

## Getestet und wieder rausgenommen

- **SiliconFlow:** 3 von 3 Tests sind fehlgeschlagen. Die Antwort war jedes Mal «503 – System is really busy», bei Fotos und auch bei reinem Text. Laut Preisliste gibt es kein Gratis-Modell für Fotos, nur einmal 1 $ Startguthaben. Das Secret darf in Cloudflare gelöscht werden.
- **Pollinations:** Bei josua-eicher ist kein Pollinations-Schlüssel eingetragen, darum konnte ich nicht testen. Pollinations hat seit Juli 2026 kein tägliches Gratis-Kontingent mehr, nur noch einmaliges Guthaben aus «Quests». Das ist nicht dauerhaft gratis.
- **Mistral und OVHcloud:** sind entfernt. Mistral hatte keinen aktiven Gratis-Plan (Fehler 402). OVH erlaubt ohne Konto nur noch 1 Anfrage pro Jahr.

## Geprüft, aber nicht geeignet

Für jede KI galten diese Regeln: Sie muss Fotos lesen können, dauerhaft gratis sein (nicht nur Startguthaben), in der Schweiz erlaubt sein, einen API-Schlüssel haben, keine Kreditkarte brauchen und kein Mini-Limit haben.

| Anbieter | Warum nicht |
|---|---|
| Google Gemini gratis | Gratis-Version in der Schweiz nicht erlaubt (darum bezahlt, siehe oben) |
| OpenRouter, Hugging Face | von dir ausgeschlossen |
| GitHub Models | eingestellt (30.7.2026) |
| Cerebras, SambaNova, NVIDIA NIM | nur Startguthaben, kein Gratis-Bildmodell oder nur zum Ausprobieren |
| Ollama Cloud | kein Gratis-Kontingent, nur bezahlt |
| Vercel AI Gateway | Gratis-Guthaben nur für Text-Modelle |
| NovAI | nur 10 Anfragen pro Tag, und das Modell ist dasselbe wie bei Z.ai |
| ModelScope | braucht eine chinesische Handynummer |
| Tencent Hunyuan, BytePlus, Liquid AI | nur einmaliges Startguthaben |

Mehr gute Gratis-KIs für Fotos gibt es im Moment leider nicht. Darum sind es 2 statt 5.
