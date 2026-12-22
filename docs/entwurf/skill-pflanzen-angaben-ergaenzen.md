---
name: pflanzen-angaben-ergaenzen
description: Füllt leere Angaben bei Pflanzen der Seite “Pflanzenkenntnisse” aus oder legt neue Pflanzen fertig ausgefüllt an. Nutzen bei “Angaben ergänzen”, “fülle die Pflanzen aus”, “füge Pflanze X hinzu”.
---

# Pflanzen-Angaben ergänzen

Für Josuas Lernseite «Pflanzenkenntnisse» (und Nurias Kopie). Antworten immer auf Deutsch, Schweizer Schreibweise (ss), kurz und einfach.

## Regeln von Josua
- **Nie von dir aus Pflanzen in seine Liste tun.** Seine Liste zeigt, was er kann. Neue nur, wenn er sie nennt.
- **Nie eine leere oder selbst gebaute Sicherung zum Laden geben.** «Sicherung laden» ersetzt auf der Seite alles (Lernstand, Listen, Einstellungen). Geliefert wird immer ein Teilen-Link: Er zeigt eine Vorschau, tut Neues dazu und füllt nur leere Felder.

## Zuerst: Gibt es den Steckbrief schon?
`katalog.json` im Repo enthält rund 1000 fertige Steckbriefe, darunter alle 819 Pflanzen der Oeschberg-Liste. Steht die Pflanze dort, muss nichts geschrieben werden. Sag Josua: Knopf «Oeschberg-Liste», Pflanze suchen, Schieber «In meine Liste». Oder schick den Link (unten genügt `{"la": "…"}`).

## Welche Liste?
- Standard: **Josuas Liste**. Grundliste: `index.html` aus dem Repo `josuaeicher-dotcom/pflanzenwerk` (`katalog.json` liegt daneben).
- **Nuria** nur, wenn er «bei Nuria» sagt. Grundliste: `index.html` aus Nurias Repo (`https-nuria-willi-pflanzenwerk`).
- Ist das Repo nicht im Arbeitsbereich: mit add_repo anhängen und klonen.

## Quellen (wichtig)
- Angaben aus eigenem Gärtner-Fachwissen in **eigenen Worten** schreiben, Stand Schweiz / Mitteleuropa.
- Bei Unsicherheit mit WebSearch prüfen, nur frei zugängliche Quellen (Info Flora, Wikipedia, Baumschul-Seiten für reine Fakten wie Höhe oder Blütezeit). Nie ganze Texte abschreiben.
- **Nie Inhalte aus iGarten oder anderen Bezahl-/Abo-Datenbanken übernehmen**, auch wenn Josua ein Abo hat. Die Seiten sind öffentlich, das Abo erlaubt nur die eigene Nutzung.
- Lieber leer lassen als raten. Bei Farnen, Gräsern ohne Zierblüte und Blattpflanzen ohne nennenswerte Blüte bleiben `farben` = [] und `bluete` = null richtig leer.

## Ablauf
1. Das Skript unten nach `angaben.py` schreiben (in einen eigenen Ordner, nicht in den Upload-Ordner).
2. Nur bei «Angaben ergänzen»: `python3 angaben.py scan <index.html> [sicherung.json]` zeigt alle Pflanzen mit leeren Feldern. Ohne Sicherung sieht das Skript nur die Grundliste. Hat er eigene Pflanzen, soll er auf der Seite «Konto» öffnen, bei «Sicherung als Datei» auf «Sicherung speichern» tippen und die Datei schicken. Sie wird nur gelesen.
3. `fills.json` schreiben, für jede Pflanze ein Eintrag:
   `[{"la":"Abies alba","felder":{"boden":"…"}}, {"la":"Galanthus nivalis","felder":{"de":"…", …alle Felder…}}]`
4. `python3 angaben.py link <index.html> fills.json [josua|nuria]` prüft die Formate und gibt den Link aus. Meldet es «hat noch leer», zuerst ergänzen.
5. Link schicken. Josua tippt ihn auf dem Gerät an, auf dem er angemeldet ist, schaut die Vorschau an und tippt «Übernehmen». Mit Konto kommt es danach auf alle Geräte.
6. Im Chat eine kurze Tabelle zeigen: Pflanze · Feld · neuer Wert, damit er alles prüfen kann. Falsches kann er mit «Bearbeiten» oder «Rückgängig» korrigieren.

## Feldformate
| Feld | Format | Beispiel |
|---|---|---|
| la | Text | `Abies alba` |
| de | Text | `Weisstanne` |
| syn | Liste Text | `["Edeltanne","Tanne"]` |
| fam | `Lateinisch (Deutsch)` | `Pinaceae (Kieferngewächse)` |
| typ | genau einer von: Nadelgehölz, Baum, Strauch, Kletterpflanze, Staude, Gras/Farn, Zwiebel/Knolle, Kraut/Gemüse, Beet-/Balkonpflanze, Kübelpflanze, Zimmerpflanze, Sukkulente, Wasserpflanze, Wildpflanze | `Staude` |
| tags | Liste aus: Frühlingsflor, Sommerflor, Herbstflor, Heckenpflanze, Bodendecker, Steingarten, Teich-/Uferpflanze, Grabbepflanzung, Gewürzpflanze, Heilpflanze, Schnittblume, Bienenweide, Vogelgehölz, Duftpflanze | `["Bienenweide"]` |
| hoehe | Höhe × Breite | `30–50 m × 6–10 m` |
| farben | Liste aus weiss, gelb, orange, rosa, rot, violett, blau, gruen, braun | `["weiss"]` |
| bluete | `[von, bis]` Monate 1–12 oder null | `[2,3]` |
| laub | Text, beginnt mit Immergrün / Sommergrün / Wintergrün | `Sommergrün, …` |
| st | Buchstaben S=Sonne, H=Halbschatten, A=Schatten | `HA` |
| boden | Text | `Frisch, humos, kalkarm` |
| verw | Text | `Solitär, Hecke` |
| bes | Text; «Giftig» erwähnen, wenn giftig (zeigt die Marke «giftig») | `Giftig; …` |
| erk | Merkmale («Daran erkennst du sie»): woran man die Pflanze in der Gärtnerei erkennt, höchstens 300 Zeichen, ohne den Namen zu verraten | `Weisse Streifen auf der Nadelunterseite; Nadeln an der Spitze eingekerbt` |

Das Feld «Merkhilfe» ist sein eigener Spruch und wird nie ausgefüllt.

## Skript `angaben.py`
```python
#!/usr/bin/env python3
"""Hilfsskript für den Skill «pflanzen-angaben-ergaenzen».

  scan <index.html> [sicherung.json]             -> Pflanzen mit leeren Feldern (JSON). Mit Sicherung: so, wie es bei ihm ist
  link <index.html> <fills.json> [josua|nuria]   -> prüft alles und gibt den Link aus, der auf der Seite «Übernehmen» öffnet

fills.json: [{"la": "Galanthus nivalis", "felder": {"boden": "...", ...}}]
Hat die Pflanze einen fertigen Steckbrief (katalog.json neben index.html), genügt {"la": "..."}.
"""
import base64, json, os, re, sys, unicodedata, zlib

TEXT = ["de", "fam", "hoehe", "laub", "boden", "verw", "bes", "erk"]
FIELDS = ["la", "de", "syn", "fam", "typ", "tags", "hoehe", "farben", "bluete", "laub", "st", "boden", "verw", "bes", "erk"]
LANG = {"la": 100, "de": 100, "fam": 100, "hoehe": 80, "bes": 600, "erk": 300}
TYPEN = ["Nadelgehölz", "Baum", "Strauch", "Kletterpflanze", "Staude", "Gras/Farn", "Zwiebel/Knolle", "Kraut/Gemüse",
         "Beet-/Balkonpflanze", "Kübelpflanze", "Zimmerpflanze", "Sukkulente", "Wasserpflanze", "Wildpflanze"]
TAGS = TYPEN + ["Frühlingsflor", "Sommerflor", "Herbstflor", "Heckenpflanze", "Bodendecker", "Steingarten",
                "Teich-/Uferpflanze", "Grabbepflanzung", "Gewürzpflanze", "Heilpflanze", "Schnittblume", "Bienenweide",
                "Vogelgehölz", "Duftpflanze"]
FARBEN = ["weiss", "gelb", "orange", "rosa", "rot", "violett", "blau", "gruen", "braun"]
SEITE = {"josua": "https://josua-eicher.pflanzenwerk.workers.dev/", "nuria": "https://nuria-willi.pflanzenwerk.workers.dev/"}

def grundliste(html):
    s = open(html, encoding="utf-8").read(); i = s.find("const BASE=")
    if i < 0: sys.exit("BASE nicht gefunden in " + html)
    return {p["id"]: p for p in json.JSONDecoder().raw_decode(s[i + len("const BASE="):])[0]}

def katalog(html):
    f = os.path.join(os.path.dirname(os.path.abspath(html)), "katalog.json")
    return {p["id"]: p for p in json.load(open(f, encoding="utf-8"))["p"]} if os.path.exists(f) else {}

def name(la):
    """gleiche Pflanze, auch wenn «×»/«x», Gross/Klein oder Anführungszeichen anders sind"""
    s = "".join(c for c in unicodedata.normalize("NFD", la.lower()) if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", re.sub(r"(^|\s)[x×]\s+|×", " ", re.sub(r"[‘’´`\"]", "'", s))).strip()

def leer(v): return v is None or v == [] or (isinstance(v, str) and not v.strip())

def bestand(html, sicherung=None):
    """seine Pflanzen: Grundliste, dazu Änderungen, eigene Pflanzen und mit dem Schieber geholte (Verweis {"kat": id})"""
    base, kat, ov = grundliste(html), katalog(html), {}
    if sicherung:
        o = json.load(open(sicherung, encoding="utf-8"))
        if o.get("app") != "pflanzenkenntnisse": sys.exit("Das ist keine Sicherung der Pflanzen-Seite.")
        ov = json.loads(o["data"].get("pk:ov") or "{}")
    out = {i: {**p, **ov.get(i, {})} for i, p in base.items()}
    for i, d in ov.items():
        if i not in base: out[i] = {"id": i, **kat.get(d.get("kat"), {}), **d}
    return {i: p for i, p in out.items() if not p.get("deleted") and p.get("la")}

def pruefe(la, k, v):
    def nein(grund): sys.exit(f"{la}: {k} {grund}: {v!r}")
    if k in TEXT or k == "la":
        if not isinstance(v, str) or not v.strip(): nein("fehlt")
        if len(v) > LANG.get(k, 400): nein(f"ist länger als {LANG.get(k, 400)} Zeichen")
        if "ß" in v: nein("enthält ß, Schweizer Schreibweise ist ss")
    elif k == "typ" and v not in TYPEN: nein("nicht erlaubt")
    elif k == "syn" and not (isinstance(v, list) and all(isinstance(x, str) for x in v)): nein("muss eine Liste sein")
    elif k == "tags" and not (isinstance(v, list) and all(t in TAGS for t in v)): nein("nicht erlaubt")
    elif k == "farben" and not (isinstance(v, list) and all(c in FARBEN for c in v)): nein("nicht erlaubt")
    elif k == "bluete" and not (v is None or isinstance(v, list) and len(v) == 2 and all(isinstance(m, int) and 1 <= m <= 12 for m in v)): nein("muss [von, bis] oder null sein")
    elif k == "st" and not (isinstance(v, str) and re.fullmatch(r"[SHA]{1,3}", v)): nein("nur S, H, A")
    elif k not in FIELDS: nein("gibt es nicht")

def scan(html, sicherung=None):
    B = bestand(html, sicherung); L = []
    for i, p in sorted(B.items(), key=lambda x: x[1]["la"]):
        f = [k for k in FIELDS if k not in ("tags", "syn") and leer(p.get(k))]
        if f: L.append({"la": p["la"], "de": p.get("de"), "typ": p.get("typ"), "leer": f})
    print(json.dumps({"pflanzen": len(B), "mit_luecken": len(L), "liste": L}, ensure_ascii=False, indent=1))

def link(html, fills, wer="josua"):
    base, kat, P = grundliste(html), katalog(html), []
    fertig = {name(a): p for p in kat.values() for a in [p["la"]] + p.get("am", [])}
    da = {name(p["la"]) for p in base.values()}
    for f in json.load(open(fills, encoding="utf-8")):
        la = (f.get("la") or f.get("felder", {}).get("la") or "").strip(); pruefe(la or "?", "la", la)
        felder = {**{k: v for k, v in fertig.get(name(la), {}).items() if k in FIELDS}, **f.get("felder", {}), "la": la}
        for k, v in felder.items(): pruefe(la, k, v)
        neu = name(la) not in da
        fehlt = [k for k in FIELDS if k not in ("tags", "syn", "farben", "bluete") and leer(felder.get(k))] if neu else []
        if fehlt: print(f"Achtung, {la} ist neu und hat noch leer: {', '.join(fehlt)}", file=sys.stderr)
        P.append(felder); print(f"{'neu       ' if neu else 'ergänzt   '}{la}{'  (fertiger Steckbrief)' if name(la) in fertig else ''}")
    c = zlib.compressobj(9, zlib.DEFLATED, -15); roh = json.dumps({"v": 1, "n": "Claude", "p": P}, ensure_ascii=False, separators=(",", ":")).encode()
    code = "PK1.z" + base64.urlsafe_b64encode(c.compress(roh) + c.flush()).decode().rstrip("=")
    print("\n" + SEITE[wer] + "#teilen=" + code)
    if len(code) > 6000: print("\nSehr lang: besser den Code (ab PK1.) in eine .txt-Datei schreiben und schicken. Er fügt ihn bei «Meine Listen» → «Übernehmen» ein.", file=sys.stderr)

if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["scan"] and len(a) in (2, 3): scan(*a[1:])
    elif a[:1] == ["link"] and len(a) in (3, 4): link(*a[1:])
    else: sys.exit(__doc__)
```
