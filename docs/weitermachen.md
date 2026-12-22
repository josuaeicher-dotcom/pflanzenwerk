# Weitermachen: Stand vom 22.12.2026, 18:45

**Regel von Josua (22.12., 17:43 und 17:50): In seine Liste kommen keine neuen Pflanzen.** Seine 207 sind die, die er kann. Der normale Link zeigt nur sie.
Die Pflanzen von Oeschberg stehen getrennt davon in der **«Oeschberg-Liste»** (eigener Knopf, Adresse `#oeschberg`): 819 Pflanzen (1. Lehrjahr 160, Zierpflanzen 258, Stauden 463; **kein Landschaftsbau**),
mit «Hast du schon», Suche, allen Filtern, Fotos und einem Schieber, der eine einzelne Pflanze in die eigene Liste holt. Geholte sind mit «lerne ich noch» angeschrieben, bis sie sicher sind (dreimal richtig).

## So funktioniert die Oeschberg-Liste
- Gleiche Karten wie die Startseite: `OE` (offen?), `oeListe()`, `POOL()` (gezeigter Bestand: `ALL` oder Oeschberg), `pVon(id)`, `fremd(p)` (hat er nicht: nichts zum Bearbeiten), `oeZeile(p)` (Schieber), `oeBand()` (Titel, Knöpfe), `oeAuf(an,still)`, `oeWeg()`, `oeSchalten(id)`.
- Geholte Pflanzen sind Verweise `{kat:"id"}` in `pk:ov`. `lernNoch()` = geholt und noch nicht sicher; Liste zum Lernen `amt-neu` («Lerne ich noch»), Filter `S.sp` «k».
- KIs: Alle 819 stehen in `LISTE` (jetzt 899), neue ganz hinten. Wer eine Pflanze anschaut, holt sie nach vorne (`wunsch`). Jede zehnte Minute gehört den alten Fotos (`NACH_NEBEN` 100 pro Tag).
- Die Zurück-Taste schliesst zuerst ein offenes Fenster, dann die Oeschberg-Liste (`t_zurueck.py`).

## Fertig gebaut (Phase 1)
- **Offizielle Pflanzenlisten** (Oeschberg, Version 22_01): 1. Lehrjahr 160 Pflanzen, 2. und 3. Lehrjahr Zierpflanzen 258. (Diese Ansicht im Fenster gibt es nicht mehr, dafür die Oeschberg-Liste, siehe oben. Der Stand mit den Knöpfen «alle dazutun» liegt im Commit f9590ad.)
- **Katalog** `katalog.json`: 515 fertige Steckbriefe (20 neue). Gebaut mit `werkzeug/katalog/bauen.py`. Angeboten bei «Neue Pflanze» (`katVorschlag`), in der Suche (`katNeu`) und beim automatischen Ausfüllen. Auch offline.
- **Merkmale** («Daran erkennst du sie», Feld `erk`) bei allen Pflanzen: im Steckbrief, nach jeder Antwort, im Lerntest-Ergebnis, bei der Pflanze des Tages, als dritter Tipp (nur wenn der Text den Namen nicht verrät: `verraet`), wahlweise im Hör-Modus.
- **Speichern**: voller Speicher gibt eine Meldung, vorher ging die Änderung still verloren. Serie zählt über 120 Tage hinaus.
- **Serie-Retter**: die Erinnerung am Abend nennt die Serie, wenn heute noch nicht gelernt wurde (`erMerken`, `sw.js`).
- **Behoben**: Kasten «0 sicher, 0 unsicher» war halb so breit und abgeschnitten (Klasse `fsum` doppelt vergeben, neu `fstand`); Meldungen unten verdeckten die Knöpfe offener Fenster (jetzt oben, Antippen schliesst).
- **Fotoprüfung**: Kreuzungen mit «x» und «×» gelten als gleiche Pflanze (`laKey`), vorher 5 doppelt; die neuen Katalog-Pflanzen stehen am Schluss von `LISTE` (jetzt 512).

Einzeln geprüft und grün: `t_amtlich` (neu, 182 Prüfungen), `t_fotoliste`, `t_erinnerung`, `t_erinnerung_seite`, `t_sw`, `t_sw_langsam`. **Der volle Durchlauf `alle.sh` fehlt noch** (12 von etwa 60 Teilen grün, keiner rot, dann unterbrochen).

## Nächste Schritte
1. `bash werkzeug/helfer/lauf.sh` (testet eine Kopie in `/tmp/lauf`, Ergebnis `/tmp/alle.log`, etwa 40 Minuten), Fehler beheben.
2. Phase 1 veröffentlichen: Sicherheits-Scan, Eintrag in `docs/durchsicht-2026-12-13.md`, `git push origin HEAD:main` zuerst bei Josua, dann bei Nuria, Builds und Live-Seite prüfen.
3. **Rätsel des Tages** bauen (Entwurf unten).
4. **Fotoprüfung schneller**: nur Fotos laden, die eine neue Stimme bekommen können (heute lädt sie jede Minute dieselben 8), Z.ai nach mehreren Limits länger pausieren, bei neuen Fotos bis etwa 3 Gemini-Stimmen pro Minute. Gemini nie bei Nachprüfungen.
5. Fehlersuche: OneDrive-Verbindung nach dem Neuladen, selten geprüfte Teile.
6. Listen Stauden (624) und Garten- und Landschaftsbau (410): `amtlich_stauden.txt` (Schlüssel `s`), `amtlich_galabau.txt` (`g`), fehlende Steckbriefe als `neu_*.txt`. Quelle: PDFs auf https://www.oeschberg.ch/entdecken/pflanzenlisten, im Browser mit pdf.js lesen. Schrift `f9` = 1. Lehrjahr, `f8` = 2. und 3., schwarze Kästchen = Blütemonate. Diese Pflanzen nicht alle in `LISTE` aufnehmen, sonst warten die Nachprüfungen wochenlang.

### Entwurf «Rätsel des Tages»
- Eine Gattung mit 4–10 Buchstaben aus der eigenen Liste, 6 Versuche. Richtige Stelle, anderswo im Wort, nicht drin: Farbe und Zeichen, nie nur Farbe.
- Raten darf man jede Gattung aus der eigenen und den offiziellen Listen; Unbekanntes zählt nicht als Versuch.
- Nach jedem Fehlversuch ein Hinweis mehr: Pflanzenart, Familie (ausser sie verrät die Gattung), Merkmale, deutscher Name verdeckt, deutscher Name ganz.
- Am Schluss die Pflanzen dieser Gattung mit Merkmalen, «Diese Gattung lernen», «Noch ein Rätsel», kleine Statistik. Zählt nicht als Lerntag.
- Ansicht `lzView="raetsel"`, Speicher `pk:raetsel`, eigene Bildschirm-Tastatur und normale Tastatur (`lzKey`), Einstieg in «Lernen» (`lzQuick`) und als Zeile in der Pflanze des Tages. Wahl über `pdtHash`, letzte 40 und die Pflanze des Tages auslassen. In der Besucher-Ansicht ausblenden, Ansicht nach dem Neuladen wieder öffnen (`konto.js`, `lz:raetsel`), Abzeichen «10 Rätsel gelöst».

## Ihm sagen, wenn es live ist
- Drei deutsche Hauptnamen heissen neu wie auf der offiziellen Liste: Bart-Nelke (vorher Steinnelke), Hunds-Rose (Hagebutte), Chinaschilf (Riesen-Chinaschilf). Der alte Name gilt weiter.
- Seine Pflanzen ändert die Seite nie von selbst: Fehlende kommen nur mit seinem Tipp dazu.
- Noch offen bei ihm: Lern-Erinnerung einschalten und «Probe schicken»; angemeldet etwas ändern und auf der KI-Seite «Speichern ins Konto» ansehen.

## Werkzeug
- `werkzeug/helfer/bauen.sh`: Worker beider Seiten bauen (nach jeder Änderung an `ai_worker.py` oder den geteilten Blöcken in `index.html`).
- `werkzeug/helfer/flick.py`: gleiche Änderung in beide `index.html` (jede Stelle muss genau passen).
- `python3 werkzeug/katalog/bauen.py <josua> <nuria>`: Merkmale, Katalog und offizielle Listen neu einsetzen.
- `python3 werkzeug/live_einsetzen.py <repo> josua|pflanzen`: `konto.js`, `abgleich.js`, `pflanzenwerk.js` einsetzen.
- `werkzeug/helfer/ki_*`: KI-Übersicht lokal zeichnen und prüfen (gehören nach `/tmp/ki`, ohne den Vorsatz `ki_`).
