# Weitermachen: Stand vom 23.12.2026, nachts

**Regel von Josua (22.12.): In seine Liste kommen keine neuen Pflanzen von selbst.** Seine 207 sind die, die er kann.
Will er eine lernen, schickt er den Namen, dann bekommt er einen Teilen-Link (Skill «pflanzen-angaben-ergaenzen»): antippen, «Übernehmen», fertig. Zweimal tippen legt nichts doppelt an (`t_teilen.py`).
Änderungen gelten immer für beide Seiten. Nurias Seite ist gleich wie Josuas, ausser Lerndokus und Namen.

## Oeschberg-Liste: abgeschaltet
- Seit dem 22.12. abends auf Wunsch nicht mehr auf der Seite. Der Code ist noch da: `window.OE_AN` in `index.html` und `OE_AN` in `werkzeug/ai_worker.py` auf `true`/`True`, dann `bauen.sh`. Test für «aus»: `t_oe_aus.py`, für «an»: `t_amtlich.py`.
- **Wenn sie zurückkommt**, will er: 1. Lehrjahr getrennt von 2./3. Lehrjahr, und die Pflanzengruppen (Zimmerpflanzen, Stauden, Gehölze …) direkt oben anklickbar, nicht unter «Filter».
- `katalog.json` (1005 fertige Steckbriefe) bleibt: Tippt man bei «Neue Pflanze» einen Namen ein, füllt ein Vorschlag alles aus.
- Aufbau: gleiche Karten wie die Startseite. `OE` (offen?), `oeListe()`, `POOL()` (gezeigter Bestand), `pVon(id)`, `fremd(p)`, `oeZeile(p)` (Schieber), `oeBand()`, `oeAuf(an,still)`, `oeWeg()`, `oeSchalten(id)`. Geholte Pflanzen sind Verweise `{kat:"id"}` in `pk:ov`; `lernNoch()` = geholt und noch nicht sicher.

## Fotos: Reihe «In der Gärtnerei»
- `kulturfotos.json` (1925 Fotos von 457 Pflanzen, von Hand ausgesucht): Gewächshaus, Verkauf, Topf, Sorten, Garten. Dazu eine Liste mit 244 falschen oder unbrauchbaren Internet-Fotos (`weg`) und Gemüse, das nur diese Fotos zeigt (`nur`).
- Gebaut mit `python3 werkzeug/fotos/bauen.py` (schreibt beide Repos) aus `daten/runde*.json`, `raus*.txt` und `nachkontrolle.json` (raus / nofrage / art). Aufbau der Datei steht oben in `bauen.py`.
- **Nach jeder neuen Runde `python3 werkzeug/fotos/pruefen.py`**: vergleicht Titel und Beschreibung mit dem Pflanzennamen. Von Auge allein rutschten 80 falsche durch (andere Art, andere Sorte, «unknown»).
- Fotos mit `n` (Name lesbar, Bonsai, gemischt bepflanzt) erscheinen nur im Steckbrief, nie in Fragen, Lernfotos und auf Karten. Karteikarten zeigen bei Gehölzen und Wildpflanzen die ausgewachsene Pflanze, sonst die Topfpflanze.
- Neue suchen geht nur mit einem echten Browser (Commons ist aus der Cloud-Shell gesperrt): `ernte.js`, `auswahl.js`, `blatt.js`, `alt.js` im eingebauten Browser ausführen, Bögen anschauen, Nummern in die Textdateien schreiben.
- Auf der Seite: `kfHolen`, `kfListe`, `kfNur`, `kfFragen`, `webSauber`. Vorkommen: Steckbrief, Bearbeiten, Foto-Fragen, Lernfotos, Karteikarten, Fotos für unterwegs. Test `t_kultur.py`.
- Ohne solche Fotos: wilde Bäume und Sträucher, Wasserpflanzen, ein paar seltene Zimmerpflanzen. Gesucht wären noch Produktionsfotos von Sommeraster (Callistephus), Erica gracilis, Amaranthus, Levkoje (Matthiola), Freesie, Kapuzinerkresse, Nüsslisalat.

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
- Skill «pflanzen-angaben-ergaenzen»: Die neue Fassung ist vorgeschlagen, er muss sie auf der Karte speichern. Der alte Text rät noch zur leeren Sicherung, das würde beim Laden alles ersetzen.
- Er muss noch die Lern-Erinnerung einschalten und «Probe schicken».
- Er muss die Seite auf Handy und Laptop je einmal angemeldet öffnen, dann kommen die Listen zusammen.

## Werkzeug
- `bash werkzeug/helfer/lauf.sh`: alle Tests an einer Kopie des letzten Commits in `/tmp/lauf`, Ergebnis `/tmp/alle.log` (rund 30 Minuten).
- `werkzeug/helfer/bauen.sh`: Worker beider Seiten bauen (nach jeder Änderung an `ai_worker.py`, am Katalog oder an den geteilten Blöcken in `index.html`). Es schreibt auch `wrangler.jsonc`: Bindungen und Migrationen darum in `ai_worker.py` ändern.
- `werkzeug/helfer/flick.py`: gleiche Änderung in beide `index.html` (jede Stelle muss genau passen).
- `python3 werkzeug/katalog/bauen.py <josua> <nuria>`: Merkmale, Katalog und offizielle Listen neu einsetzen.
- `python3 werkzeug/live_einsetzen.py <repo> josua|pflanzen`: `konto.js`, `abgleich.js`, `pflanzenwerk.js` einsetzen.
- `werkzeug/test/t_affe.py [Schritte] [Saat] [Josua|Nuria|alle] [leer|voll|pw|oe]`: klickt zufällig herum und sucht JS-Fehler.
- `werkzeug/helfer/ki_*`: KI-Übersicht lokal zeichnen und prüfen (gehören nach `/tmp/ki`, ohne den Vorsatz `ki_`).
- Veröffentlichen: zuerst Josua (`git push origin HEAD:main`), dann Nuria. Nach 95 Sekunden Builds und Live-Seite prüfen (WebFetch `/sw.js?neu=N`).
