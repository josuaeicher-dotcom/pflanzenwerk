# Mein Fortschritt – Kurz-Design (2026-12-06)

## Warum
Josua lernt täglich mit der Seite. Serie, Abzeichen und «sicher»-Zahl gibt es schon, aber verstreut und ohne Verlauf. Er will sehen, wie er vorankommt, und ob er bis zur Prüfung fertig wird.

## Ziele
- Eigener Bereich «Mein Fortschritt» (neue Ansicht im Lernen-Dialog, Knopf «Fortschritt» oben neben «Lernen»).
- Inhalt: grosse Zahl «X von N sicher» mit Balken; Verlauf-Diagramm (sicher, geübt pro Woche); Lernkalender (letzte ~17 Wochen, Kästchen pro Tag, Stärke = Antworten); Fortschritt nach Pflanzentyp; Prognose (Tempo der letzten 28 Tage; mit Prüfungsdatum: nötige Pflanzen pro Woche); 10 schwierigste Pflanzen mit «Jetzt üben»; Serie (aktuell, beste); Abzeichen und «Lernstand zurücksetzen» ziehen hierher um.
- Lernen-Startseite zeigt statt Abzeichen/Lernstand eine kurze Zeile mit Knopf «Mein Fortschritt».

## Nicht-Ziele
- Keine Push-Nachrichten, kein Vergleich mit anderen.
- Keine neue Pflanzen-Logik: «sicher» bleibt Serie ≥ 3.

## Daten
- Neuer Schlüssel `pk:verlauf` = `{ "YYYY-MM-DD": {s, g, a, r} }` (s = sicher, g = schon geübt, a = Antworten an dem Tag, r = davon richtig), max. 400 Tage. Wird bei jeder Antwort (statPut) und beim Laden aktualisiert. Läuft mit dem Konto automatisch mit (alle `pk:`-Schlüssel).
- Kalender nimmt zusätzlich `pk:days` (Lerntage der letzten 120 Tage, schon vorhanden), damit er ab dem ersten Tag gefüllt ist.
- Verlauf vor heute gibt es nicht; das Diagramm sagt das («Der Verlauf beginnt am …»).

## Ansätze
1. Neue Ansicht im bestehenden Lernen-Dialog (gewählt): nutzt Dialog, Fokus-Logik, «hard»-Start ohne neuen Code.
2. Eigener Dialog: doppelte Logik.
3. Eigene Unterseite: bricht Offline-App und Sync.

## Auslieferung
Wie immer: quelle.html → bauen.sh → Josua (violett), Nuria (blau), beide Claude-Versionen; sw.js-Versionen erhöhen; Tests; push beider Repos; live prüfen.

## Dem Bauer überlassen
Diagramm als inline SVG, Farben aus den bestehenden CSS-Variablen, mobil zuerst (390 px).
