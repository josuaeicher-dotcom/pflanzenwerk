# Freigabe-Code: andere sehen Josuas Stand (nur lesen)

## Warum
Im ÜK oder in der Schule wollen Leute Josuas Pflanzenwerk sehen. Er will sich dafür nicht auf fremden Geräten anmelden.

## Was (von Josua entschieden)
- Josua erstellt auf seiner Seite einen 6-stelligen Code. Er gilt 3 Tage.
- Wer die Seite öffnet und den Code eingibt, sieht alles: Pflanzenliste mit Steckbriefen (auch eigene Pflanzen und Änderungen), Meine Listen, Lernstand und Fortschritt, Pflanzenwerk mit Lerndokus und zugeordneten Pflanzen.
- Immer der aktuelle Stand.
- Nur anschauen: nichts bearbeiten, kein Lernen und kein Lerntest.
- Ohne Code ist nichts sichtbar.

## Nicht-Ziele
- Keine Konten für Besucher, kein Bearbeiten, keine Lernrunden der Besucher.
- Nur Josuas Seite (nicht Nurias).

## Anti-Ziele (wäre ein Fehlschlag)
- Josuas Daten auf dem Gerät des Besuchers gespeichert (localStorage, IndexedDB).
- Ein Besucher ändert Josuas Daten.
- Der Code lässt sich durch Ausprobieren finden.
- Nach Ablauf oder Löschen des Codes geht es noch.

## Ansätze
1. **Lese-Kopie auf dem Server (gewählt, Claudes Wahl, Josua: «mache es eif gut»).** Josuas Seite schickt beim Erstellen und nach jedem Abgleich eine Kopie seines Stands an den Worker. Der Besucher bekommt nur diese Kopie. Keine neuen Schlüssel, gratis.
2. Server liest direkt im Konto: braucht einen Google-Dienstschlüssel mit Zugriff auf alle Daten; mehr Risiko, mehr Einrichtung.
3. Code direkt im Konto (ohne Server): 6 Stellen wären durchprobierbar, Firestore kann nicht bremsen. Verworfen.

## Wie (Claudes Wahl)
**Worker (nur josua-eicher):** neues Durable Object `Freigabe` (SQLite), eine Instanz pro Konto-uid.
- `POST /api/freigabe` `{token, was:"neu"|"info"|"weg"}`: Firebase-Token prüfen (wie `/api/pw-zugang`), nur `PW_BESITZER`. `neu` macht einen neuen Code (alter wird ungültig, neue Generation), 3 Tage. `info` gibt Code, Ablauf, Zeit des letzten Stands. `weg` löscht Code, Stand und Fotos.
- `POST /api/freigabe/stand` `{token, data:{pk:…}, t}`: Stand ersetzen (nur wenn ein Code gilt; max. 8 MB).
- `POST /api/freigabe/foto` `{token, id, d}`, `POST /api/freigabe/fotos` `{token}` (welche schon da), `POST /api/freigabe/doku` `{token, id, html}` für eigene Lerndokus.
- `POST /api/freigabe/ansehen` `{code}`: falsche Versuche gebremst (pro IP höchstens 8 in 15 Minuten, insgesamt höchstens 60 pro Stunde, dann gesperrt). Richtig → Cookie `pkans=<bis>.<gen>.<hmac>` (HttpOnly, Secure, SameSite=Strict, Path=/), läuft mit dem Code ab.
- `GET /api/freigabe/daten`, `GET /api/freigabe/foto?id=`, `GET /api/freigabe/doku?id=`: nur mit gültigem Cookie (Generation muss noch stimmen, sonst 401).
- `/pflanzenwerk/*`: `pwDarf` akzeptiert auch ein gültiges `pkans`-Cookie.

**Seite, Besitzer:** im Konto-Fenster «Freigabe-Code»: erstellen, Code gross anzeigen mit Ablauf und «Stand gesendet um …», löschen. Solange ein Code gilt, wird der Stand nach jedem Abgleich (und nach Änderungen, gebündelt) gesendet; Fotos und eigene Lerndokus nur, wenn neu.

**Seite, Besucher:** «Mit Code ansehen» im Konto-Fenster (abgemeldet) und über `#ansehen`. Nach richtigem Code lädt die Seite im Besucher-Modus (Merker in sessionStorage, nur dieser Tab):
- Ganz am Anfang holt die Seite den Stand (synchron) und ersetzt `localStorage` nur im Speicher: alles Lesen kommt aus der Kopie, alles Schreiben bleibt im Speicher und ist beim Schliessen weg.
- Kein Konto, kein Abgleich, keine IndexedDB-Ablage von Josuas Daten, kein Rundgang, keine 17-Uhr-Frage.
- Lernen, Lerntest, Neue Pflanze, Bearbeiten, Löschen, Teilen, Sicherung und Konto sind ausgeblendet. Oben ein Band: «Du schaust Josuas Pflanzen an, nur lesen. Stand vom … · Ansicht beenden».
- Fotos und Lerndokus kommen vom Server (mit Cookie).

## Dem Bauenden überlassen
Genaue Texte, Aussehen des Bands und des Code-Fensters (im Stil der Seite).
