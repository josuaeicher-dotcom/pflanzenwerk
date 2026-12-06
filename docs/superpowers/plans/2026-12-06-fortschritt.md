# Mein Fortschritt Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Ansicht «Mein Fortschritt» im Lernen-Dialog mit Verlauf, Kalender, Gruppen, Prognose, schwierigsten Pflanzen, Serie und Abzeichen.

**Architecture:** Alles in `werkzeug/quelle.html` (grüne Grundversion), gebaut mit `werkzeug/bauen.sh` in alle 4 Seiten. Neuer synchronisierter Schlüssel `pk:verlauf`. Neue lzView `"fort"`.

**Tech Stack:** Vanilla-JS, inline SVG, Playwright (Python) für Tests.

**Spec:** docs/superpowers/specs/2026-12-06-fortschritt-design.md

## Global Constraints
- `pk:verlauf` = `{ "YYYY-MM-DD": {s,g,a,r} }`, höchstens 400 Tage.
- «sicher» = Serie ≥ 3 (unverändert).
- Bestehende Tests müssen grün bleiben; Fokus bleibt im Dialog.

## Review Focus
1. Kein Verlauf (neues Gerät, alles leer) → Ansicht zeigt freundliche Hinweise, kein Absturz, Prognose «noch zu wenig Daten».
2. Kaputter `pk:verlauf`-Inhalt (kein JSON, falsche Typen) → wird ignoriert.
3. Prüfungsdatum vorbei oder fehlt → keine Wochen-Zahl, kein Fehler.
4. Alle Pflanzen sicher → Prognose «Alle sicher», schwierigste-Liste leer mit Hinweis.
5. Gelöschte Pflanzen zählen nicht mit.

---

### Task 1: Verlauf speichern und Ansicht
**Files:** Modify `werkzeug/quelle.html` (statPut, lzSetup, lzRender, lzClick, Kopfzeile, CSS); Test `werkzeug/test/t_fortschritt.py`.
**Produces:** `vlLoad() -> {day:{s,g,a,r}}`, `vlMark(ok?:bool)`, `fortHtml() -> string`, Knopf `#fortBtn`, `lzShow("fort")`.

- [ ] Test: alle 4 Seiten; `#fortBtn` öffnet Ansicht mit Überschrift «Mein Fortschritt»; nach `statPut` (richtig) ist `vlLoad()[heute].a===1`; mit leerem/kaputtem Speicher keine pageerror; künstlicher Verlauf 30 Tage → SVG-Diagramm hat Linie, Kalender hat ≥ 100 Kästchen; «Jetzt üben» startet Runde; axe ohne Verstösse.
- [ ] Test laufen lassen → FEHLER.
- [ ] Implementieren.
- [ ] Test + bestehende Seitentests grün, commit.

### Task 2: Ausliefern
- [ ] bauen.sh, sw.js-Versionen beider Repos erhöhen, Tests, commit/push beide Repos, Cloudflare-Deploy prüfen, Claude-Versionen veröffentlichen, live ansehen.
