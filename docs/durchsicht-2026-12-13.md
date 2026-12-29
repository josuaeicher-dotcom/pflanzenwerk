# Durchsicht der ganzen Seite (13.12.2026) – Stand und Übergabe

Auftrag (Josua, 20:29): «alles alles» anschauen (Layout, Aufbau, Abläufe, Tempo, Tutorial/Rundgang,
Inhalte, Sicherheit …), Fehler beheben, Ideen am Schluss nennen. Beide Seiten (Josua und Nuria).

Arbeitszweig: `durchsicht-2026-12-13` (beide Repos), **am 13.12. 21:40 auf main übernommen und LIVE** (Josua sw v95, Nuria v91).
Prüf-Werkzeuge: `werkzeug/durchsicht/*.py` (Bilder aller Ansichten, Tempo, Rundgang, axe, Daten, Syntax).
Neuer Test: `werkzeug/test/t_durchsicht.py` (in alle.sh), 42 Prüfungen, grün.

## Erledigt
- Handy: «Filter»/«Angaben» öffneten unsichtbar unterhalb → rollen jetzt hin (panelZeigen)
- Filter: leerer Kreis (Klasse .fsum doppelt) → `#filters .fsum` eigene Regel
- Aussehen: Reiter auf dem Handy abgeschnitten → 2×2
- Mehr-Menü: Einträge einheitlich (awBtn/rgBtn «btn small», Farbe der Seite wie Eintrag); Menüs bleiben im Bild (gehen nach links auf)
- Handy-Kopf: 6 Knöpfe in 3 Reihen (Lernen nur breit, wenn Konto in der Reihe), Werkzeuge in einer Zeile → Liste schon im 1. Bildschirm
  (Regel steht in werkzeug/pflanzenwerk.js! Quellen == Seite geprüft mit live_einsetzen)
- Texte: «13. Dez..», Karteikarten «Pflanzen: 207 von 207», Familien-Platzhalter, Fotos für unterwegs
- Fotos für unterwegs: Server-Listen zählen nicht zu den 40 eigenen Suchen (wkLa, wkServer)
- Fehler: «Rückgängig»-Knopf bei Meldungen ohne Rückgängig (eigenes Foto, Fotos neu prüfen) hätte fremde Änderung rückgängig gemacht
- Fehler: Schrift-Ladecode 13× wiederholt (feldbuch_einsetzen.py jetzt idempotent)
- Fehler: Lerndokus vor dem Zugangs-Cookie geöffnet → blieben bis Neuladen leer (pwListe merkt 404 nicht, pwZugangHolen zeichnet neu)
- Rundgang neu (beide Seiten): Pflanze des Tages, Hören/Antippen/Foto, Teilen, Pflanzenwerk richtig, angemeldet bleiben,
  Freigabe-Code nur Josua (fgSatz), Sicherung, Mehr; Version «fertig2» → einmal Hinweis-Meldung für alte Nutzer
- Daten Josua: Weiss-/Nordmannstanne Pfahlwurzler; Kanzan blüht mit Austrieb; Carduus defloratus ≠ Nickende Distel;
  Blattpflanzen ohne Blüte ohne Farbe; Laub mit Immergrün/Sommergrün (Laub-Filter); Lemna Araceae; Frydek = Samt-Pfeilblatt
- Nuria: Konto-Teil mit «angemeldet bleiben» übernommen (Freigabe bei ihr aus), t_anmeldung läuft jetzt für beide
- Geprüft ohne Befund: axe 28 Zustände hell/dunkel 0 Verstösse; Tempo (Handy-CPU ×4) alles < 0,25 s; Offline-Speicher ok
  (im eingebauten Browser der Claude-App sind Service Worker gesperrt, normal); Sicherheit der Änderungen ok

## Erledigt um 21:40
- alle.sh: 49 Testgruppen ALLE OK; sw.js erhöht; main gepusht; live geprüft (neuer Rundgang, panelZeigen, /api/fotos-liste 200)

## Erledigt ab 23:20
- «failure» der Cloudflare-Builds: vorübergehend (nächster Push mit gleichem Code: success)
- Karteikarten: nach 60 Pflanzen ohne Fotos → Server-Liste zuerst (wkServer), Test in t_durchsicht
- Angeschaut ohne Befund: Pflanze des Tages (Frage/Antwort), Lerntest-Auswertung, Hören-Option, Druckblatt Karteikarten,
  angemeldeter Konto-Dialog (beide Seiten)

## Abschluss (14.12., ca. 00:30)
- Karteikarten-Korrektur live (Josua sw v96, Nuria v92), Cloudflare-Bau beider Seiten success, alle.sh 49 Gruppen ALLE OK
- Durchsicht abgeschlossen; Vorschläge und Ideen unten wurden Josua genannt

## Nachtrag 14.12. (auf Wunsch von Josua)
- Nuria-Daten korrigiert: doppelte Namen (Gold-Garbe, Gold-Fetthenne, Berg-Waldrebe), 55 Laub-Angaben mit Immergrün/Sommergrün/Wintergrün,
  28 Blütenfarben ohne Blütezeit geleert, Weiss-/Nordmannstanne Pfahlwurzler; t_durchsicht prüft Daten jetzt für beide Seiten (Nuria sw v93)

## Nicht geändert (Vorschläge für Josua)
- Namen: Hagebutte → Hunds-Rose, Schwertlilie → Sibirische Schwertlilie, Erdbeerrhabarber → Rhabarber, Kalanchoe ceratophylla ohne deutschen Namen
- Claude-Versionen (Artifacts josua_claude.html 6.12., Nuria claude_index.html 9.12.) sind alt
## Ideen
- Lerndoku: Pflanzen-Vorschlag aus dem Text direkt beim Hochladen; Wochenziel/Erinnerung; Prüfungsmodus mit Fotos aus dem eigenen Betrieb;
  Rundgang-Kapitel «Neu» bei Änderungen; Daten-Check als Knopf (findet doppelte Namen, fehlende Angaben)
- Suchliste des Servers neu erzeugen: `python3 werkzeug/ai_worker.py josua-eicher ../https-nuria-willi-pflanzenwerk/index.html` (ohne zweiten Pfad wird die Liste LEER!) – nach neuen Pflanzen nötig

## Nachtrag 14.12.: OneDrive-Live-Ansicht
- Microsoft blockiert OneDrive in einem Fenster (iframe), und im neuen Teilen-Dialog gibt es kein «Einbetten» mehr.
- Neu holt die Seite die Word-Datei selbst: Gast-Schlüssel von `api-badgerp.svc.ms` (wie die OneDrive-Webseite), dann `my.microsoftpersonalcontent.com/_api/v2.0/shares/u!<Link>/driveItem` (Ersatz: `api.onedrive.com/v1.0/shares/…`), Download, Umwandeln mit mammoth wie beim Hochladen, Bereinigen mit `pwRein`.
- Alles im Browser (CORS erlaubt), kein Worker nötig. Bei 401 einmal neuer Schlüssel. Unveränderte Datei (gleiches `lastModifiedDateTime`) wird nicht nochmals geladen. Link mit Bearbeiten-Recht: Warnung.
- Nicht offiziell dokumentiert: Wenn Microsoft das ändert, fällt die Ansicht auf die gespeicherte Version zurück (mit Hinweis).
- Achtung beim Einsetzen: `python3 werkzeug/live_einsetzen.py /home/claude/repo josua` und `… https-nuria-willi-pflanzenwerk pflanzen`. Mit dem falschen Namen bekommt die Seite das falsche Konto-Dokument (KONTO_DOK)!

## Nachtrag 20./21.12. (Josua: «alles richtig fertig machen», vor allem die KI-Seite)
- KI-Seite: Verlauf behält jetzt 730 Tage (vorher 14). Tage vor dem gespeicherten Verlauf werden einmal aus dem Foto-Gedächtnis
  nachgezählt (`verlaufNachzaehlen`, Schlüssel `verlauf_alt` / `verlauf_alt_v`), ohne Aufteilung nach KI.
- KI-Seite: Zeitraum-Wahl (14 Tage / 30 Tage / 3 Monate / Alles, `?zeit=`), ab 93 Tagen Wochen-Säulen, 4 Kennzahlen für den Zeitraum,
  Kurve «So wächst das Foto-Gedächtnis», Aufrufe pro Tag (Josua/Nuria), Tabelle aller Tage, Sprung-Leiste oben.
  Farben nach dataviz-Skill geprüft (hell und dunkel). Tabellen mit Tastatur verschiebbar (axe: 0 Verstösse).
- Lernseite (beide): Listen direkt umbenennen und löschen (mit «Rückgängig»); Test `t_listen_aktionen.py` (in alle.sh).
- Lernseite (beide): Art und Licht auf den Karten bei mittlerer Breite immer auf eigener Zeile (Container-Abfrage auf `.sum`).
- Nuria: ai_worker.py ist wieder gleich wie bei Josua; ihr worker.js neu erzeugt.

## Nachtrag 21.12. (Josua: «nicht angemeldet», Hintergrund nach Neu-Anmelden weg)
- Ursache auf unserer Seite: Bei einem Fehler beim Speichern ins Konto stand «kein Zugriff aufs Konto, bitte neu anmelden».
  «Abmelden» hat danach alle Daten vom Gerät gelöscht, auch die, die nie im Konto ankamen (Test t_abmelden.js hat das nachgestellt).
- Neu: Abmelden und Konto wechseln gehen nur, wenn nichts mehr offen ist (dGet leer); vorher wird immer ein Stand «Vor dem Abmelden» aufgehoben.
- Neu: Fehlertext mit Code (permission-denied, unauthenticated, resource-exhausted, invalid-argument), kein Rat zum Abmelden.
  Bei unauthenticated/permission-denied einmal still einen neuen Anmelde-Schlüssel holen und nochmals versuchen.
- Neu: Die Seite meldet Fehler beim Speichern (und «klappt wieder») an /api/konto-meldung. Die KI-Übersicht zeigt sie unter «Speichern ins Konto».
- Neu: Erster Abgleich ohne Grundstand (neues Gerät oder nach dem Abmelden): bei Widersprüchen gilt das Konto, Listen ohne Grundstand
  werden nicht vereinigt. Sonst überschreiben Werte, die die Seite beim Laden selber schreibt (pk:aussehen, pk:pdt, pk:pw), das Konto.
- Erledigt am 22.12.: Google liess den Dienst Firestore für das Projekt nicht mehr zu (403 «Permission denied on the service»). Seither eigener Speicher `/api/konto`. Damals offen: Die Meldungen auf der
  KI-Übersicht zeigen den Code. Bei permission-denied die Regeln in der Firebase-Konsole prüfen:
  match /nutzer/{uid}/{dok=**} { allow read, write: if request.auth != null && request.auth.uid == uid; }

## Nachtrag 22.12. (Josua: «optimiere alles, suche Fehler, baue ein, was gut ist»)
Gefundene Fehler
- **Falsche Fotos bei Sortengruppen und Sorten.** `wkSuchName` machte aus «Begonia Rex-Gruppe», «Begonia Elatior-Gruppe» usw. nur «Begonia»:
  vier Begonien, zwei Geranien und zwei Phloxe hatten genau dieselben Fotos (live geprüft). Und die Seite liess Sorten beim Suchen ganz weg
  (Korkenzieher-Hasel zeigte normale Hasel). Neu: `WK_ALIAS` (Gruppe → passende Art), `wkSorte` (Commons-Ordner «Art 'Sorte'» und Titel-Suche),
  Fotos der Art füllen nur auf und tragen `o:1`. Die LISTE im Worker führt Sorten einzeln. Einmalige Umstellung im Gedächtnis: Schlüssel `aufgeraeumt`.
  Geräte holen betroffene Pflanzen neu (Merkzeichen `s3`).
- «Fuchsia-Hybriden» wurde wegen des Bindestrichs nie gefunden (hing 8 Tage).
- KI-Seite zählte Antworten der KIs als «geprüfte Fotos» (23'447 statt 11'954). Neu Zähler `fo`/`fb` pro Tag, Tage davor nachgezählt (`verlauf_alt_v` 2).
  Am Tag der Umstellung ergänzen sich beide Zahlen.
- Art «x» zählte als brauchbar; «489 von 488 Pflanzen»; fertiges Datum trotz leerer Warteschlange; Cohere 525 übrig trotz Monatslimit; Gemini 10 $ und 20 $.
- Nach 30 Tagen wären alle 11'954 Fotos nochmals zur KI gegangen. Neu nur neue Fotos und alte Urteile von Cloudflare allein (`von='cf'`).
- Groq meldet 100 Anfragen pro Tag (nicht 1000): die Seite nimmt jetzt die gemeldete Grenze.
- Bearbeiten: «Abbrechen» und Esc verwarfen Eingaben ohne Nachfrage. Excel-Datei: Texte mit = + - @ wurden Formeln. Word-Datei: Steuerzeichen machten sie kaputt.
Neu
- «Foto → Namen» mit den geprüften Internet-Fotos (vorher brauchte es eigene Fotos, es gab keine). Test `t_fotofrage.py`.
- «Auffrischen»: Geübtes kommt nach 1, 3, 7, 21 und 60 Tagen wieder dran (`WDH`, `wdhListe`). Test `t_heute.py`.
- Lern-Erinnerung per Web Push (`/api/erinnerung`, Tabelle `erinnerung`, Cron ruft `erinnern()`). Der Schlüssel entsteht im Durable Object und
  bleibt dort. Die Nachricht ist leer, den Text schreibt der Service Worker aus dem Gerätespeicher `pk-erinnerung`. Tests `t_erinnerung.mjs`, `t_erinnerung_seite.py`.
- KI-Seite gekürzt (12'600 → ca. 4'000 px am PC): Doppeltes weg, Einzelheiten in drei aufklappbaren Teilen; Speichern ins Konto zeigt den letzten Erfolg (einmal pro Tag und Gerät).
- Foto-Frage: Zeigt das Foto auch eine andere Pflanze der Liste (gleicher Foto-Name) oder nur die Art, zählt dieser Name auch (`fotoGleich`); beim Antippen kommt er nie als falsche Antwort.

## Nachtrag 22.12. mittags (Josua: die KIs sollen dauernd weiterprüfen, damit alles mit der Zeit besser wird)
- Die Änderung vom Morgen (gute Urteile nie wiederholen) ist ersetzt durch eine laufende **Nachprüfung** (`nachschicht`, `nachUrteil`):
  nur Gratis-KIs, nie Gemini; nur wenn kein neues Foto wartet und mindestens zwei Gratis-KIs frei sind; Urteile ab 20 Tagen Alter;
  höchstens 400 pro Tag (UTC), davon bis zur Nachtschicht höchstens 200. Eine Runde durch alle Fotos dauert ca. 30 Tage.
- Sicherheit `foto.g` (1 bis 4): bestätigt +1, widersprochen −2, bei 0 oder weniger gilt das neue Urteil. So kippt ein mehrfach bestätigtes Urteil nicht wegen eines Ausreissers.
- Gelöschte Fotos (404/410) bekommen `von='weg'` und verschwinden; bei überlastetem Server bleibt das Foto.
- Wiederholte Suche nach 30 Tagen: `wkNeuste` holt die neusten Uploads (Commons nach Datum, iNaturalist nach Datum), `listeErgaenzen` nimmt sie zur Liste dazu (höchstens 60).
- Geräte erneuern Listen vom Server nach 7 Tagen still (`wkErneuern`), damit Korrekturen ankommen.
- KI-Seite: Karte «Wird laufend besser» mit den letzten Korrekturen. Test `t_nachpruefung.mjs`.

## Nachtrag 22.12. abends (Oeschberg-Liste, ruhiger Start, Zurück-Taste)
Neu
- **Oeschberg-Liste** als eigene Ansicht, Josuas 207 Pflanzen bleiben unverändert (siehe `weitermachen.md`). Tests `t_amtlich.py`, `t_oe_sync.js`.
- **Merkmale** («Daran erkennst du sie») bei allen Pflanzen, **Rätsel des Tages** (`t_raetsel.py`), Serie-Retter in der Abend-Erinnerung.
- **Zurück-Taste** schliesst das offene Fenster statt die Seite zu verlassen (`t_zurueck.py`).
- Start ohne Springen: vorher verschob sich die Seite beim Laden (0.24 am Handy, 0.85 am Laptop), jetzt 0. Zeichnen der langen Liste am langsamen Handy 320–600 ms → 67–90 ms.
Gefundene Fehler
- Sorten mit Apostroph («Johnson's Blue», «Emerald 'n' Gold») wurden abgeschnitten.
- Suche «ahorn» fand «Viola cornutA HORNveilchen» (Namen ohne Trennzeichen zusammengehängt). «× Heucherella» stand unter × statt H.
- Voller Gerätespeicher: Änderungen gingen still verloren, jetzt kommt eine Meldung.
- Design «Insel»: Knöpfe verdeckten den Konto-Knopf. Links im Inhaltsverzeichnis gedruckter Lerndokus gingen nicht.
- Kasten «0 sicher, 0 unsicher» war halb so breit und abgeschnitten; Meldungen unten verdeckten Knöpfe offener Fenster.
- Neophyten und geschützte Arten: falsche Hinweise bei einigen Pflanzen berichtigt (Anhang 2.1 und 2.2 der Freisetzungsverordnung).
- KIs: Kreuzungen mit «x» und «×» waren doppelt; jede Minute wurden dieselben 8 Fotos geladen, auch wenn keine neue Stimme möglich war.
- OneDrive-Link einer Lerndoku nach dem Neuladen: bleibt, auch wenn das Speichern ins Konto gerade klemmt (Test in `t_listen_fehler.js`).

## Nachtrag 22./23.12. nachts (Konto-Speicher, Fotos aus der Gärtnerei, alles nochmals geprüft)
Neu
- Reihe «In der Gärtnerei» mit Fotos aus Gewächshaus, Verkauf und Topf (am 23.12. nachmittags auf Wunsch wieder gelöscht, siehe unten).
- **Konto speichert beim eigenen Dienst** statt bei Firestore, die Anmeldung bleibt gleich. `t_konto_dienst.mjs`, `t_konto_echt.mjs`.
- **Übernehmen per Link** zeigt gleich die Pflanzen statt eines Feldes mit Code. `t_teilen.py`.
- Oeschberg-Liste auf Wunsch wieder ausgeschaltet.
Gefundene Fehler
- «Übernehmen» zweimal getippt legte alle Pflanzen doppelt an.
- Lernen: Das grosse Foto zeigte den lateinischen Namen, auch wenn genau der gefragt war.
- 244 Internet-Fotos zeigten die falsche Pflanze oder waren unbrauchbar (z. B. Wildkohl beim Blumenkohl).
- Steckbriefe: 57 geändert, davon rund 15 mit falschen oder ungenauen Sätzen, «giftig» oder «reizt die Haut» bei gut 30 Pflanzen ergänzt, Verkaufsverbote seit September 2024 eingetragen (Hanfpalme, Goldrohrbambus, Glattblatt-Aster, Lupine, Kirschlorbeer).
- Tests hingen davon ab, ob die Foto-Datei schon geladen war (`t_lernfotos`, `t_pdt`, `t_neu`).

## Nachtrag 23.12. nachmittags
- **Reihe «In der Gärtnerei» gelöscht** (Wunsch von Josua), auf beiden Seiten und überall, wo ihre Fotos vorkamen. Die falschen Internet-Fotos bleiben ausgeblendet, zehn Gemüse bei Nuria behalten ihre eigenen Fotos unter «Ganze Pflanze». Test `t_kultur.py` prüft jetzt, dass nichts davon übrig ist.

## Nachtrag 29.12.
Neu
- Verbundene Lerndokus auf der Seite bearbeiten, die Änderung steht in der Word-Datei (`word.js`).
- Suche in allen Lerndokus, «Mich abfragen», «Rechtschreibung prüfen», Lerndokus ohne Internet lesen.
- Blütenkalender, Rechner mit Rechenweg und Aufgaben, Lernspiel «Paare finden».
Weg
- CheapLLM (keine Gratis-Stufe mehr), alte Stile im Pflanzenwerk, Knöpfe der Lerndoku ins Menü «Mehr».
Gefundene Fehler
- Offline-Speicher: Dauerte ein Bild oder ein Programmteil bei schlechtem Netz länger als zwei Sekunden, kam stattdessen die Startseite. Das Bild blieb leer, das Word-Programm ging nicht. `t_sw_langsam.py`.
- Rätsel des Tages: Bei Pflanzen, die auf Deutsch gleich heissen (Ginkgo, Phlox, Diascia), stand die Lösung schon im letzten Hinweis, bei Ananas im Familiennamen. `t_raetsel.py`.
- Felder im Konto-Fenster hatten noch den rohen Browser-Rahmen.
