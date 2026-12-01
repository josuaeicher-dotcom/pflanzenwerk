# Pflanzenwerk auf Josuas Lernseite – Design

## Warum
Josua (Gärtner EFZ, Pflanzenproduktion) muss für Schule, Betrieb und JardinSuisse ein «Pflanzenwerk» führen: eine Sammlung seiner Handlungskompetenzen (Lerndokus), zu jeder die Pflanzen, mit denen er bei dieser Arbeit gearbeitet hat. Es wird nicht bewertet, aber er braucht es und will es für später haben. Die Lerndokus schreibt er in Word (OneDrive). Die Pflanzen will er selber zuordnen.

## Ziele
- Neuer Bereich **«Pflanzenwerk»** auf https://josua-eicher.pflanzenwerk.workers.dev (nur Josuas Seite, Nurias Seite bleibt unverändert).
- Übersicht der 13 Handlungskompetenzen mit schönen Namen (mit ä, ö, ü), Herkunft (Schulauftrag / Lerndoku Betrieb), Anzahl Pflanzen, Titelbild.
- Jede Lerndoku **auf der Seite lesbar** (als Webseite mit Bildern und Tabellen, gut auf dem Handy), dazu **Word** und **PDF** zum Herunterladen.
- Pro Handlungskompetenz **«+ Pflanze hinzufügen»** aus den Pflanzen der Seite (Suche lateinisch/deutsch), Entfernen mit einem Tipp. Jede Pflanze öffnet ihren Steckbrief.
- Im **Steckbrief** jeder Pflanze: «Im Pflanzenwerk: Topfen, Rabatten bepflanzen» (antippbar).
- **«Diese Pflanzen lernen»**: Lerntest nur mit den Pflanzen einer Handlungskompetenz.
- **«Pflanzenwerk drucken»**: alle Handlungskompetenzen mit ihren Pflanzen als eine druckbare Seite (→ PDF über den Browser).
- **KI-Vorschläge (freiwillig)**: Knopf «Pflanzen vorschlagen». Zwei KIs lesen die Lerndoku und wählen aus Josuas Pflanzenliste; nur Pflanzen, die beide nennen, werden vorgeschlagen. Josua bestätigt jede einzeln. Nie automatisch hinzufügen.

- **Neue Version hochladen / eigene Lerndoku hinzufügen** direkt auf der Seite: Word-Datei wählen, der Browser wandelt sie um (mammoth.js, nur beim Hochladen geladen), Bilder werden verkleinert. Gespeichert auf dem Gerät (IndexedDB) und im Konto (Firestore `nutzer/{uid}/pwdocs/{id}`, je Doku < 900 KB).
- **OneDrive live (zusätzlich, freiwillig):** pro Lerndoku einen OneDrive-Einbettungslink eintragen → Ansicht «Live aus OneDrive» (iframe) + «In Word bearbeiten». Die gespeicherte Version bleibt immer als Rückfall da (Umschalter).
- **Nuria:** gleicher Bereich auf ihrer Seite, aber ohne Josuas 13 Lerndokus (sie lädt ihre eigenen hoch).

## Nicht-Ziele
- Pflanzen, die nicht in der Liste sind, direkt im Pflanzenwerk anlegen (dafür gibt es «Neue Pflanze»).
- Login-Schutz für die Lerndokus: Josua hat entschieden, dass alle mit dem Link sie sehen dürfen.
- Ein eigener Word-Editor auf der Seite (Bearbeiten geht über Word/OneDrive).

## Anti-Ziele
- Die Lernseite darf nicht langsamer oder unübersichtlicher werden (Lerndokus erst laden, wenn man sie öffnet; nicht im Offline-Vorrat).
- Eine KI fügt nichts allein und nichts ungefragt hinzu.

## Vorgehen (gewählt: A)
- A) Eigener Bereich in der Lernseite (gewählt) – alles an einem Ort, Lerntest und Steckbriefe direkt verbunden.
- B) Eigene zweite Seite – aufgeräumter, aber getrennt vom Lernen.
- C) Nur «Meine Listen» + PDF-Link – schnell, aber kein echtes Pflanzenwerk.

## Wie (Entscheide)
- **Inhalt:** Beim Bauen werden die Word-Dateien in HTML umgewandelt (Überschriften, Absätze, Listen, Tabellen, Bilder, Bildunterschriften), Bilder als verkleinerte JPG. Ablage im Josua-Repo unter `pflanzenwerk/<slug>/` (index.json, Bilder, Original-.docx, PDF). Liste aller Lerndokus in `pflanzenwerk/liste.json` (slug, Name, Herkunft, Anzahl Wörter, Titelbild, Kapitel).
- **Namen:** Säen und Keimarten · Vegetative Vermehrung (Kopf- und Triebteilstecklinge) · Blatt- und Blattteilstecklinge · Topfen · Rabatten bepflanzen · Gefässe bepflanzen · Pflanzenschutz mit Nützlingen · Pflanzenschutzmittel spritzen · Giessen und Düngen · Pinzieren · Rücken · Pflanzen überwintern · Kulturablauf Pelargonien. Herkunft: Blatt- und Blattteilstecklinge und Pelargonien = Schulauftrag, Rest = Lerndoku.
- **Speichern der Pflanzen-Zuordnung:** `pk:pw` im Browser (`{slug: [pflanzenId,…]}`) und im Konto synchronisiert (wie Listen und Lernstand).
- **Sicherheit:** Lerndoku-HTML wird beim Bauen erzeugt (kein fremdes HTML zur Laufzeit), Text wird escaped; CSP bleibt.
- **Vorschläge ohne KI:** Pflanzen, deren lateinischer Name im Text der Lerndoku steht, werden direkt als «steht in deiner Lerndoku» vorgeschlagen.
- **KI:** neuer Worker-Endpunkt `/api/pw-vorschlag` (Slug + Kurztext + Kandidaten-Namen), zwei Reserve-/Cloudflare-KIs nach den bestehenden Regeln, Schnittmenge, Ergebnis im Gedächtnis zwischengespeichert, Tageslimit.
- **Tests:** Python/Playwright-Seitentest (Übersicht, Doku öffnen, Pflanze hinzufügen/entfernen, Steckbrief-Verweis, Lerntest-Auswahl, Drucken), Worker-Test für den KI-Endpunkt.

## Dem Builder überlassen
Genaues Aussehen im Stil der Seite (dunkles Design, Lila-Akzent), Platz des Knopfes in der Kopfzeile auf dem Handy, Dateinamen.
