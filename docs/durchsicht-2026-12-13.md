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

## Offen (nächste Schritte, ab 23:20)
1. GitHub-Check «Workers Builds» meldet bei beiden Seiten «failure» (auch der Zweig-Bau), obwohl der neue Stand live ist.
   Ursache unklar (Log nur im Cloudflare-Dashboard, Build 41c21c88-…). Vermutung: Zweig-Bau (Vorschau) kann Durable Objects
   nicht, oder Schritt nach dem Hochladen. Prüfen: nächster Push auf main → Status? Sonst Josua bitten, das Log zu öffnen.
2. Weiter durchsehen, was noch nicht angeschaut ist: eingeloggter Konto-Dialog (nur mit Test-Firebase), Freigabe-Ansicht,
   Hör-Modus, Pflanze des Tages am Abend (Frage-Phase), Lerntest-Auswertung (Bestätigen «Trotzdem auswerten»), Druckansichten
3. Antwort an Josua (Deutsch, kurz, «Genutzte Skills: …») mit Ergebnis und Ideen (siehe unten)

## Nicht geändert (Vorschläge für Josua)
- Namen: Hagebutte → Hunds-Rose, Schwertlilie → Sibirische Schwertlilie, Erdbeerrhabarber → Rhabarber, Kalanchoe ceratophylla ohne deutschen Namen
- Nuria-Daten: doppelte deutsche Namen (Schafgarbe, Fetthenne, Clematis), viele Laub-Angaben ohne Immergrün/Sommergrün
- Claude-Versionen (Artifacts josua_claude.html 6.12., Nuria claude_index.html 9.12.) sind alt
## Ideen
- Lerndoku: Pflanzen-Vorschlag aus dem Text direkt beim Hochladen; Wochenziel/Erinnerung; Prüfungsmodus mit Fotos aus dem eigenen Betrieb;
  Rundgang-Kapitel «Neu» bei Änderungen; Daten-Check als Knopf (findet doppelte Namen, fehlende Angaben)
