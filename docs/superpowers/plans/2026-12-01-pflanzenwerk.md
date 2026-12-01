# Pflanzenwerk Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Bereich «Pflanzenwerk» auf beiden öffentlichen Seiten: Lerndokus lesen/hochladen/OneDrive-live, Pflanzen pro Handlungskompetenz zuordnen (Text-Treffer + zwei KIs), Steckbrief-Verweis, Lerntest, Drucken.

**Architecture:** Statische Lerndokus (nur Josua) werden beim Bauen aus Word nach `pflanzenwerk/` umgewandelt. Die Oberfläche ist ein eigenes Skript `werkzeug/pflanzenwerk.js`, das wie `konto.js` in die öffentlichen Seiten eingebaut wird; `quelle.html` bekommt nur einen harmlosen Haken `window.PW_CARD`. Hochgeladene Dokus: mammoth.js im Browser → bereinigtes HTML → IndexedDB + Firestore. KI-Vorschlag über neuen Worker-Endpunkt.

**Tech Stack:** Python (python-docx, Pillow, LibreOffice), Vanilla-JS, Firebase (vorhanden), Cloudflare Worker + Workers AI (vorhanden), mammoth.js 1.x (BSD-2, vendored).

**Spec:** docs/superpowers/specs/2026-12-01-pflanzenwerk-design.md

## Global Constraints
- Nurias Seite bekommt keine der 13 Lerndokus von Josua.
- Namen mit ä/ö/ü wie in der Spec; Herkunft: Blatt-/Blattteilstecklinge und Pelargonien = «Schulauftrag», Rest «Lerndoku».
- Keine KI fügt allein oder ungefragt Pflanzen hinzu; KI-Vorschlag nur bei Einigkeit von zwei KIs.
- `pk:pw` ist der einzige neue localStorage-Schlüssel (wird automatisch im Konto synchronisiert); Dokument-Inhalte nie in `pk:`-Schlüssel.
- Lerndokus werden nicht vorab in den Offline-Vorrat geladen.

## Review Focus
1. Hochgeladene Word-Datei mit Skript/Links (`javascript:`) → nur erlaubte Tags/Attribute bleiben (Test in Task 3).
2. Sehr grosse Word-Datei (> 20 MB) → freundliche Meldung, nichts gespeichert (Test in Task 3).
3. Ungültiger OneDrive-Link (fremde Seite) → abgelehnt, gespeicherte Version bleibt (Test in Task 3).
4. Pflanze aus der Liste gelöscht, aber noch im Pflanzenwerk → wird übersprungen, kein Absturz (Test in Task 3).
5. KI-Endpunkt mit Fremd-Herkunft oder riesigem Text → 403 bzw. gekürzt (Test in Task 2).

---

### Task 1: Lerndokus umwandeln (`werkzeug/pw_bauen.py`)
**Files:** Create `werkzeug/pw_bauen.py`, `werkzeug/lerndokus/*.docx` (Kopien), Output `pflanzenwerk/liste.json`, `pflanzenwerk/<slug>/{doku.html,*.jpg,<slug>.docx,<slug>.pdf}`; Test `werkzeug/test/t_pw_bauen.py`.
**Produces:** `liste.json` = `[{"slug","name","herkunft","titelbild","kapitel":[str],"text":str(≤8000),"woerter":int,"pdf","docx"}]`; `doku.html` = HTML-Fragment (h2/h3 mit id, p, ul, table, figure>img+figcaption), Bildpfade relativ `/pflanzenwerk/<slug>/bN.jpg`.
- [ ] Test: 13 Einträge, Topfen hat Kapitel «1. Einleitung», jedes `doku.html` ohne `<script`, Bilder existieren, Name «Säen und Keimarten».
- [ ] Implementieren (Deckblatt/Inhaltsverzeichnis überspringen bis zur ersten Überschrift-1; Bilder ≤1100 px JPEG q82; PDF mit soffice).
- [ ] Test grün, commit.

### Task 2: KI-Endpunkt `/api/pw-vorschlag` (`werkzeug/ai_worker.py`)
**Interfaces:** POST `{name:str, text:str(≤8000), kand:[{id,la,de}](≤800)}` → `{ids:[id], zwei:bool}` oder `{ids:[], grund:str}`.
- [ ] Test `werkzeug/test/t_pw.mjs`: zwei Mock-Antworten {1,2,3} & {2,3,9} → ids der Nummern 2,3; nur eine Antwort → ids leer + grund; fremde Origin → 403.
- [ ] Implementieren (Prompt mit nummerierter Liste, JSON `{"nr":[…]}`; erste KI wie askFree, zweite via `zweiteAntwort`; Schnittmenge).
- [ ] Worker-Tests grün, commit.

### Task 3: Oberfläche (`werkzeug/pflanzenwerk.js`) + Einbau
**Files:** Create `werkzeug/pflanzenwerk.js`, `pflanzenwerk/mammoth.browser.min.js` (beide Repos); Modify `werkzeug/quelle.html` (Haken in `card().det`), `werkzeug/josua_bauen.py` und Nuria `werkzeug/nuria_bauen.py` (Skript einbauen, `window.PW_LISTE="/pflanzenwerk/liste.json"` nur Josua); Test `werkzeug/test/t_pflanzenwerk.py`.
**Interfaces:** `pwOpen()`, `pwDoku(id)`, `window.PW_CARD(p) -> html`, Speicher `pk:pw = {p:{docId:[plantId]}, d:{docId:{name,herkunft,od?,t?}}}`; eigene Dokus IndexedDB `pw/docs` und Firestore `nutzer/{uid}/pwdocs/{id}`.
- [ ] Test (Playwright, beide Seiten): Knopf «Pflanzenwerk» da; Josua 13 Karten, Nuria 0 + «Lerndoku hinzufügen»; Topfen öffnen zeigt «1. Einleitung»; Pflanze hinzufügen → Karte zählt 1, Steckbrief der Pflanze zeigt «Im Pflanzenwerk: Topfen»; entfernen; «Diese Pflanzen lernen» legt Liste an; Hochladen einer Test-docx mit `<script>`-Text → angezeigt, kein script-Element; OneDrive-Link `https://evil.example` abgelehnt, `https://onedrive.live.com/embed?resid=X` angenommen → iframe + Umschalter; gelöschte Pflanze im Werk → kein Fehler; Drucken-Ansicht enthält alle Namen; keine Konsolenfehler.
- [ ] Implementieren.
- [ ] Alle Seiten-Tests (alt + neu) grün, commit.

### Task 4: Bauen, ausliefern, live prüfen
- [ ] bauen.sh, Worker generieren, sw.js-Versionen erhöhen, alle Tests, pull/commit/push beide Repos, Deploy-Checks, live im Browser prüfen (Josua + Nuria), Claude-Artifacts nur wenn quelle.html sichtbar geändert.
