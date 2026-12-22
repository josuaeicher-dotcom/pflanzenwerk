# Weitermachen: Stand vom 22.12.2026, abends

**Regel von Josua (22.12., 17:43 und 17:50): In seine Liste kommen keine neuen Pflanzen.** Seine 207 sind die, die er kann. Der normale Link zeigt nur sie.
Die Pflanzen von Oeschberg stehen getrennt davon in der **«Oeschberg-Liste»** (eigener Knopf, Adresse `#oeschberg`): 819 Pflanzen (1. Lehrjahr 160, Zierpflanzen 258, Stauden 463; **kein Landschaftsbau**),
mit «Hast du schon», Suche, allen Filtern, Fotos und einem Schieber, der eine einzelne Pflanze in die eigene Liste holt. Geholte sind mit «lerne ich noch» angeschrieben, bis sie sicher sind (dreimal richtig).

## So funktioniert die Oeschberg-Liste
- Gleiche Karten wie die Startseite: `OE` (offen?), `oeListe()`, `POOL()` (gezeigter Bestand: `ALL` oder Oeschberg), `pVon(id)`, `fremd(p)` (hat er nicht: nichts zum Bearbeiten), `oeZeile(p)` (Schieber), `oeBand()` (Titel, Knöpfe), `oeAuf(an,still)`, `oeWeg()`, `oeSchalten(id)`.
- Geholte Pflanzen sind Verweise `{kat:"id"}` in `pk:ov`, das Konto bleibt so klein. `lernNoch()` = geholt und noch nicht sicher; Liste zum Lernen `amt-neu` («Lerne ich noch»), Filter `S.sp` «k».
- KIs: Alle 819 stehen in `LISTE` (jetzt 899), neue ganz hinten. Wer eine Pflanze anschaut, holt sie nach vorne (`wunsch`). Jede zehnte Minute gehört den alten Fotos (`NACH_NEBEN` 100 pro Tag). Bis alle Fotos geprüft sind, dauert es etwa zwei Wochen.
- Gibt es nichts zu suchen, ruht die Suche 10 Minuten (`sucheRuhe`), sonst läse der Dienst fast 3 Mio. Zeilen am Tag (Gratis-Grenze 5 Mio.).
- Die Zurück-Taste schliesst zuerst ein offenes Fenster, dann die Oeschberg-Liste (`t_zurueck.py`).
- Der Stand mit den Knöpfen «alle dazutun» (wollte er nicht) liegt im Commit f9590ad.

## Aufbau
- **Katalog** `katalog.json`: 1005 fertige Steckbriefe. Gebaut mit `werkzeug/katalog/bauen.py` aus `amtlich_*.txt` (Listen), `neu_*.txt` (eigene Texte), `merkmale_*.txt`. Welche Listen auf die Seite kommen, steht dort in `SEITE` (Landschaftsbau `g` ist absichtlich nicht dabei).
- **Ruhiger Start**: Alle Stile stehen im Kopf (`werkzeug/stile_nach_oben.mjs`, läuft in `live_einsetzen.py` mit). Das letzte Aussehen (`pkc:au`) wird vor dem ersten Bild gesetzt. Test `t_start.py`.
- **Lange Listen** kommen in Portionen (`listeZeichnen`). Wer sofort alle Karten braucht, ruft zuerst `listeFertig()`. In Tests nie direkt nach dem Laden Karten zählen.
- Zahlen an den Filtern werden nur gerechnet, wenn das Feld offen ist.

## Offen
- Speichern ins Konto (seit 21.12. offen): Warum Firestore ablehnte, ist nicht belegt. Auf der KI-Seite unter «Speichern ins Konto» steht, ob es klappt; dafür muss er angemeldet etwas ändern.
- Er muss noch die Lern-Erinnerung einschalten und «Probe schicken».
- Der Skill «pflanzen-angaben-ergaenzen» kennt die Verweise `{kat:"id"}` noch nicht.

## Werkzeug
- `bash werkzeug/helfer/lauf.sh`: alle Tests an einer Kopie in `/tmp/lauf`, Ergebnis `/tmp/alle.log` (gut eine Stunde).
- `werkzeug/helfer/bauen.sh`: Worker beider Seiten bauen (nach jeder Änderung an `ai_worker.py`, am Katalog oder an den geteilten Blöcken in `index.html`).
- `werkzeug/helfer/flick.py`: gleiche Änderung in beide `index.html` (jede Stelle muss genau passen).
- `python3 werkzeug/katalog/bauen.py <josua> <nuria>`: Merkmale, Katalog und offizielle Listen neu einsetzen.
- `python3 werkzeug/live_einsetzen.py <repo> josua|pflanzen`: `konto.js`, `abgleich.js`, `pflanzenwerk.js` einsetzen.
- `werkzeug/test/t_affe.py [Schritte] [Saat] [Josua|Nuria|alle] [leer|voll|pw|oe]`: klickt zufällig herum und sucht JS-Fehler.
- `werkzeug/helfer/ki_*`: KI-Übersicht lokal zeichnen und prüfen (gehören nach `/tmp/ki`, ohne den Vorsatz `ki_`).
- Veröffentlichen: zuerst Josua (`git push origin HEAD:main`), dann Nuria. Nach 90 Sekunden Builds und Live-Seite prüfen.


## Stand 22.12., 21:45 (Limit fast erreicht, weiter um 1 Uhr, Laptop dann offline)

Live: Josua `1a8bf72` (sw v110), Nuria `310582e` (sw v107): Oeschberg-Liste raus, Konto speichert auf Cloudflare.
Noch NICHT live: Reihe «In der Gärtnerei» (kulturfotos.json), Josua sw v111, Nuria sw v108. Liegt auf dem Zweig `zwischenstand-2026-12-22` in beiden Repos.

Alle 464 Foto-Reihen sind angeschaut. Was noch raus muss, steht in `werkzeug/fotos/nachkontrolle.json`.

1. `nachkontrolle.json` in `werkzeug/fotos/bauen.py` einbauen, `python3 werkzeug/fotos/bauen.py` (schreibt beide Repos). Callistephus hat danach keine Kulturfotos mehr (gewollt, beide waren unklar).
2. `t_kultur` in `werkzeug/test/alle.sh`, beide Repos committen, voller Testlauf.
3. Veröffentlichen: Josua, dann Nuria. Live-Prüfung ohne Browser: WebFetch auf `/sw.js?neu=N` und `/kulturfotos.json`.
4. Steckbriefe `werkzeug/katalog/neu_*.txt` lesen (die ersten 12 Stauden sind gut), danach neu bauen.
5. Doku: Liste aus und wie man sie einschaltet (`window.OE_AN`, `OE_AN` in ai_worker.py; Wunsch: Lehrjahr 1 und 2./3. getrennt, Pflanzengruppen oben direkt anklickbar), Konto-Speicher statt Firestore, Kulturfotos.
6. Skill `pflanzen-angaben-ergaenzen` (Entwurf in /tmp/skill/neu/SKILL.md, Abschnitt «Gibt es den Steckbrief schon?» anpassen), aufräumen, Schluss-Liste an Josua.
