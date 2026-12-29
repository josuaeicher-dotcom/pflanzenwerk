# Weitermachen: Stand vom 29.12.2026, nachmittags

## ZUERST LESEN: Zwischenstand 29.12., 13:45 (Josua: «speichere kurz alles, mach später weiter»)
- **Live** auf beiden Seiten: Josua `d6df999` (sw v113), Nuria `f2d5e82` (sw v110): Word-Dateien auf der Seite bearbeiten, langsames Netz, Rätsel-Tipps.
- **Fertig und noch nicht live** (Branch `arbeit-2026-12-29` in beiden Repos, sw v114/v111): Suche in allen Lerndokus, «Mich abfragen», Rechtschreibung prüfen, Lerndokus ohne Internet, Blütenkalender, Paare finden, Rechner, Lerndoku vorlesen, Rot im dunklen Modus, Warnung vor dem Verbinden, wenn Seite und Word verschieden sind.
- Ganzer Testlauf auf `d04f305`/`a0744f4` (alles ausser Rechner, Vorlesen, Rot, Warnung): Hälfte «rest» ALLE OK, Hälfte «seiten» bis t_kultur ohne Fehler, dann unterbrochen. Einzeltests der neueren Teile sind OK.
- **Nächste Schritte:** 1. `bash werkzeug/helfer/lauf.sh` auf dem neuen Stand. 2. Wenn ALLE TESTS OK: Branch nach `main` (zuerst Josua, dann Nuria), 100 s warten, Checks und `/sw.js?neu=N` ansehen. 3. Live mit echter KI prüfen: `/api/pw-fragen` und `/api/pw-korrektur` (bisher nur mit nachgestellter KI getestet). 4. `python3 werkzeug/test/t_affe.py 250 7 alle pw` und `… voll`. 5. Kleine Lücke: `pwkBloecke` überspringt den Text eines Listenpunkts, der selber Unterpunkte hat (kommt in seinen Lerndokus bisher nicht vor). 6. Kurze Liste an Josua, dazu die Frage, ob das GitHub-Repo privat werden soll.

**Regel von Josua (22.12.): In seine Liste kommen keine neuen Pflanzen von selbst.** Seine 207 sind die, die er kann.
Will er eine lernen, schickt er den Namen, dann bekommt er einen Teilen-Link (Skill «pflanzen-angaben-ergaenzen»): antippen, «Übernehmen», fertig. Zweimal tippen legt nichts doppelt an (`t_teilen.py`).
Änderungen gelten immer für beide Seiten. Nurias Seite ist gleich wie Josuas, ausser Lerndokus und Namen.

## Lerndokus und Word (seit 29.12.)
- **Verbundene Lerndokus kann man auf der Seite bearbeiten**, die Änderung geht direkt in die Word-Datei im OneDrive. Dafür muss der Link «Jeder mit dem Link» + «Kann bearbeiten» sein. Darf er nur anzeigen, führt `pwRechtKasten()` in drei Schritten zu einem neuen Link.
- `werkzeug/word.js` (Kopie in `/pflanzenwerk/word.js`, wird erst bei Bedarf geladen) ändert nur die Absätze, Listen, Tabellen und Bilder, die wirklich anders sind. `markiert()` nummeriert die Absätze beim Umwandeln (`data-w`, `data-wb`, `data-wz`), `schreiben()` vergleicht vorher/nachher und setzt die Änderung in die neuste Datei ein. Vor dem Hochladen wird das Ergebnis zurückgelesen und verglichen; passt es nicht, wird nichts geschrieben.
- Hochladen: `pwOdPut` mit `If-Match` (Datei bis 3,2 MB auf einmal, grössere in Stücken über `createUploadSession`). 412 = im Word hat sich etwas geändert: neu holen, zusammenführen, nochmals. 423 = in Word offen: wartet als `offen:<id>` in IndexedDB, `pwNachholen()` versucht es jede Minute.
- **Geprüft an OneDrive (29.12., von seiner Seite aus, ohne etwas zu ändern):** Gast-Schlüssel darf schreiben, falsche Versionsmarke gibt 412, Hochlade-Sitzung geht auf und lässt sich abbrechen. Ein echtes Speichern hat Josua noch nicht gemacht.
- Schul-/Firmen-OneDrive (sharepoint.com) geht nicht. Josua will nicht nochmals eine Testdatei machen müssen.
- **Suche in allen Lerndokus** (`pwAlleSuchen`), **«Mich abfragen»** (`pwFragen`, Server `/api/pw-fragen`, Fragen in `fragen-<id>` auf dem Gerät und im Konto; der Server lässt nur Fragen durch, deren Antwort im Text steht).
- **Rechtschreibung prüfen** (`pwkStart`, Server `/api/pw-korrektur`): eine KI sucht, eine andere bestätigt, der Server lässt nur kleine Änderungen an eindeutigen Stellen durch. Botanische Namen bleiben. Geändert wird nur, was man antippt.
- **Ohne Internet**: Was man angemeldet einmal geöffnet hat, liegt mit Bildern als `kopie:<slug>` in IndexedDB, die Liste als `kopie:liste`. Beim Abmelden räumt `pwKopienWeg()` auf.
- **Vorlesen** (Menü «Mehr», `pwlStart`, Zustand `PWV`, nicht `PWL`: das ist die Liste der Lerndokus): Satz für Satz mit der Stimme des Geräts, Absatz antippen springt hin, Tempo in `pkc:lies`. Test `t_vorlesen.py`.
- **Verbinden**: Sind Seite und Word verschieden, fragt es zuerst nach («Trotzdem verbinden»).
- Tests: `t_word.py`, `t_word_sonder.py` (Felder, Kommentare, Überarbeiten-Modus bleiben erhalten), `t_doku_suche.py`, `t_doku_offline.py`, `t_abfragen.py`, `t_fragen.mjs`, `t_korrektur.mjs`, `t_korrektur_seite.py`. Die Knöpfe Word, PDF, Drucken, Versionen und Löschen sind im Menü «Mehr» der Lerndoku (in Tests `pfade.mehr(pg, "#pwWord")`).

## Neu auf der Seite (29.12.)
- **Blütenkalender** (Menü «Mehr», `blkOpen()`), Test `t_bluetenkalender.py`. **Paare finden** (unter «Lernen» und bei der Pflanze des Tages, `paStart()`, Bestzeit in `pk:paare`), Test `t_paare.py`. **Rechner** (Menü «Mehr», `reOpen()`, Formeln in `RE`, gleich wie in seinen Lerndokus), Test `t_rechner.py`.
- CheapLLM hat seit dem 14.12. keine Gratis-Stufe mehr und ist abgeschaltet (`eingestellt` in `KI_LISTE`). Tests der ganzen Kette laden mit `ladeWorker('worker.js', true)`.

## Oeschberg-Liste: abgeschaltet
- Seit dem 22.12. abends auf Wunsch nicht mehr auf der Seite. Der Code ist noch da: `window.OE_AN` in `index.html` und `OE_AN` in `werkzeug/ai_worker.py` auf `true`/`True`, dann `bauen.sh`. Test für «aus»: `t_oe_aus.py`, für «an»: `t_amtlich.py`.
- **Wenn sie zurückkommt**, will er: 1. Lehrjahr getrennt von 2./3. Lehrjahr, und die Pflanzengruppen (Zimmerpflanzen, Stauden, Gehölze …) direkt oben anklickbar, nicht unter «Filter».
- `katalog.json` (1005 fertige Steckbriefe) bleibt: Tippt man bei «Neue Pflanze» einen Namen ein, füllt ein Vorschlag alles aus.
- Aufbau: gleiche Karten wie die Startseite. `OE` (offen?), `oeListe()`, `POOL()` (gezeigter Bestand), `pVon(id)`, `fremd(p)`, `oeZeile(p)` (Schieber), `oeBand()`, `oeAuf(an,still)`, `oeWeg()`, `oeSchalten(id)`. Geholte Pflanzen sind Verweise `{kat:"id"}` in `pk:ov`; `lernNoch()` = geholt und noch nicht sicher.

## Fotos: Reihe «In der Gärtnerei» gelöscht
- **Josua hat die Reihe am 23.12. löschen lassen.** Nicht wieder einbauen und nicht vorschlagen. Ihre Fotos sind überall weg: Steckbrief, Bearbeiten, Foto-Fragen (auch angefangene Runden), Lernfotos, Karteikarten, Fotos für unterwegs. Test `t_kultur.py`.
- `kulturfotos.json` heisst noch so, enthält aber nur noch die Korrekturen an den Internet-Fotos: 244 falsche oder unbrauchbare (`weg`), 3 in die richtige Reihe umgeteilte (`um`) und 10 Gemüse (`nur`, alle nur in Nurias Liste), bei denen im Internet der Wildkohl oder Ähnliches kommt. Diese zehn zeigen unter «Ganze Pflanze» ihre eigenen Fotos (`f`).
- Gebaut mit `python3 werkzeug/fotos/bauen.py` (schreibt beide Repos) aus `daten/runde*.json`, `raus*.txt` und `nachkontrolle.json` (raus / nofrage / art). Aufbau der Datei steht oben in `bauen.py`. Nach jeder Änderung `python3 werkzeug/fotos/pruefen.py`: vergleicht Titel und Beschreibung mit dem Pflanzennamen, von Auge allein rutschen falsche durch.
- Fotos mit `n` (Name lesbar, untypisch) erscheinen nur im Steckbrief, nie in Fragen, Lernfotos und auf Karten.
- Auf der Seite: `kfHolen`, `kfNur`, `kfListe`, `wkList`.
- **Nur falls er sie selber zurückwill:** Die ganze Auswahl (1925 Fotos von 457 Pflanzen) liegt weiter in `werkzeug/fotos/daten/`. In `bauen.py` bei `"f"` wieder alle Pflanzen nehmen (`dict(sorted(aus.items()))`) und den Code der Seite aus Commit `bfd082f` holen. Neue Fotos suchen geht nur mit einem echten Browser (`ernte.js`, `auswahl.js`, `blatt.js`, `alt.js`).

## Konto
- Gespeichert wird beim eigenen Dienst `/api/konto` (Klasse `Konto`, ein Durable Object pro Konto in Josuas Worker, auch für Nurias Seite). Vorher Firestore: Google lehnte jede Anfrage mit 403 ab, darum blieb alles auf dem Gerät. Die Anmeldung macht weiterhin Firebase.
- Ob Konten speichern, steht in `/api/fotos-stand?json` unter `kontoOk`. Grenzen: `KO_*` in `ai_worker.py`. Tests: `t_konto_dienst.mjs`, `t_konto_echt.mjs`.

## Steckbriefe
- 1027 botanische Namen mit GBIF verglichen (22.12.): keiner falsch. Alle Texte der Grundlisten und des Katalogs am 23.12. nochmal gelesen.
- Neophyten: Listen `NEO` in `index.html` nach Freisetzungsverordnung Anhang 2.1 und 2.2 (seit 1.9.2024) und der Empfehlung des Cercle Exotique. Die Marke erscheint von selbst, der Satz dazu steht auch in «Besonderes».
- «Geschützt» heisst: Liste der NHV (Anhang 2, ganze Schweiz) oder Kanton Bern (NSchV). Nicht aus dem Kopf schreiben.

## Aufbau
- **Ruhiger Start**: Alle Stile stehen im Kopf (`werkzeug/stile_nach_oben.mjs`, läuft in `live_einsetzen.py` mit). Das letzte Aussehen (`pkc:au`) wird vor dem ersten Bild gesetzt. Test `t_start.py`.
- **Lange Listen** kommen in Portionen (`listeZeichnen`). Wer sofort alle Karten braucht, ruft zuerst `listeFertig()`. In Tests nie direkt nach dem Laden Karten zählen.
- Zahlen an den Filtern werden nur gerechnet, wenn das Feld offen ist. Die Zurück-Taste schliesst zuerst ein offenes Fenster (`t_zurueck.py`).
- KIs: Gibt es nichts zu suchen, ruht die Suche 10 Minuten (`sucheRuhe`), sonst läse der Dienst fast 3 Mio. Zeilen am Tag (Gratis-Grenze 5 Mio.).

## Offen
- **Beide GitHub-Repos sind öffentlich.** Seine Lerndokus sind auf der Seite nur mit Anmeldung lesbar, im Repo kann sie aber jeder ansehen. Die Seite braucht das öffentliche Repo nicht. Am 29.12. gefragt, ob es privat werden soll; umstellen erst, wenn er ja sagt.
- Skill «pflanzen-angaben-ergaenzen»: Die neue Fassung ist am 23.12. nachmittags nochmals vorgeschlagen (ohne die Gärtnerei-Fotos), er muss sie auf der Karte speichern. Der alte Text rät noch zur leeren Sicherung, das würde beim Laden alles ersetzen.
- Er muss noch die Lern-Erinnerung einschalten und «Probe schicken».
- Er muss die Seite auf Handy und Laptop je einmal angemeldet öffnen, dann kommen die Listen zusammen.

## Werkzeug
- Die Hilfsskripte finden ihren Ordner selber (die Arbeitsumgebung wechselt, der Pfad auch). Josuas und Nurias Repo müssen nebeneinander liegen.
- `bash werkzeug/helfer/lauf.sh`: alle Tests an einer Kopie des letzten Commits in `/tmp/lauf`, Ergebnis `/tmp/alle.log` (rund 30 Minuten).
- `werkzeug/helfer/bauen.sh`: Worker beider Seiten bauen (nach jeder Änderung an `ai_worker.py`, am Katalog oder an den geteilten Blöcken in `index.html`). Es schreibt auch `wrangler.jsonc`: Bindungen und Migrationen darum in `ai_worker.py` ändern.
- `werkzeug/helfer/flick.py`: gleiche Änderung in beide `index.html` (jede Stelle muss genau passen).
- `python3 werkzeug/katalog/bauen.py <josua> <nuria>`: Merkmale, Katalog und offizielle Listen neu einsetzen.
- `python3 werkzeug/live_einsetzen.py <repo> josua|pflanzen`: `konto.js`, `abgleich.js`, `pflanzenwerk.js` einsetzen.
- `werkzeug/test/t_affe.py [Schritte] [Saat] [Josua|Nuria|alle] [leer|voll|pw|oe]`: klickt zufällig herum und sucht JS-Fehler.
- `werkzeug/helfer/ki_*`: KI-Übersicht lokal zeichnen und prüfen (gehören nach `/tmp/ki`, ohne den Vorsatz `ki_`).
- Veröffentlichen: zuerst Josua (`git push origin HEAD:main`), dann Nuria. Nach 95 Sekunden Builds und Live-Seite prüfen (WebFetch `/sw.js?neu=N`).
