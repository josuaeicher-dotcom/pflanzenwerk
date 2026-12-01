# Prüft die umgewandelten Lerndokus (werkzeug/pw_bauen.py). Aufruf: python3 werkzeug/test/t_pw_bauen.py
import json, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = os.path.join(R, "pflanzenwerk")
fehler = []
def pruef(ok, text):
    if not ok: fehler.append(text)

liste = json.load(open(os.path.join(P, "liste.json"), encoding="utf-8"))
pruef(len(liste) == 13, f"13 Lerndokus erwartet, {len(liste)} gefunden")
namen = {e["name"] for e in liste}
for n in ["Säen und Keimarten", "Gefässe bepflanzen", "Pflanzen überwintern", "Rücken",
          "Pflanzenschutz mit Nützlingen", "Giessen und Düngen", "Blatt- und Blattteilstecklinge"]:
    pruef(n in namen, f"Name fehlt: {n}")
her = {e["name"]: e["herkunft"] for e in liste}
pruef(her.get("Kulturablauf Pelargonien") == "Schulauftrag", "Pelargonien = Schulauftrag")
pruef(her.get("Topfen") == "Lerndoku", "Topfen = Lerndoku")
slugs = [e["slug"] for e in liste]
pruef(len(set(slugs)) == 13 and all(re.fullmatch(r"[a-z0-9-]+", s) for s in slugs), "Slugs eindeutig und sauber")
for e in liste:
    d = os.path.join(P, e["slug"])
    h = open(os.path.join(d, "doku.html"), encoding="utf-8").read()
    pruef("<script" not in h.lower() and "javascript:" not in h.lower(), f"{e['slug']}: Skript im HTML")
    pruef(h.count("<h2") >= 3, f"{e['slug']}: zu wenig Kapitel")
    pruef("Inhaltsverzeichnis" not in h, f"{e['slug']}: Inhaltsverzeichnis nicht übersprungen")
    for src in re.findall(r'src="([^"]+)"', h):
        pruef(src.startswith(f"/pflanzenwerk/{e['slug']}/") and os.path.isfile(os.path.join(R, src.lstrip("/"))),
              f"{e['slug']}: Bild fehlt {src}")
    for k in ("pdf", "docx"):
        pruef(os.path.isfile(os.path.join(R, e[k].lstrip("/"))), f"{e['slug']}: {k} fehlt")
    pruef(0 < len(e["text"]) <= 8000 and e["woerter"] > 200, f"{e['slug']}: Text/Wörter")
    pruef((e["titelbild"] or "").endswith("/titel.svg"), f"{e['slug']}: gezeichnetes Titelbild")
    if e["titelbild"]:
        pruef(os.path.isfile(os.path.join(R, e["titelbild"].lstrip("/"))), f"{e['slug']}: Titelbild fehlt")
for e in liste:
    for b in __import__("glob").glob(os.path.join(P, e["slug"], "b*.jpg")):
        from PIL import Image
        w, h = Image.open(b).size
        pruef(h <= 1100 and w <= 1100, f"{e['slug']}: Bild zu gross {b}")
gruppen = 0
for e in liste:
    h = open(os.path.join(P, e["slug"], "doku.html"), encoding="utf-8").read()
    for t in re.findall(r'<table.*?</table>', h, re.S):
        pruef(re.sub(r"<[^>]+>|\s", "", t) or "<img" in t, f"{e['slug']}: leere Tabelle")
    for img in re.findall(r"<img[^>]*>", h):
        w = re.search(r'width="(\d+)"', img)
        pruef(w and int(w.group(1)) <= 620, f"{e['slug']}: Bild ohne Word-Grösse oder zu breit {img[:90]}")
    gruppen += len([g for g in re.findall(r'<div class="pw-bilder">(.*?)</div>', h, re.S) if g.count("<img") >= 2])
pruef(gruppen >= 5, f"Bilder nebeneinander gruppiert ({gruppen})")
sys.path.insert(0, os.path.join(R, "werkzeug")); import pw_bauen
pruef([pw_bauen.drehung_grad(x) for x in ("5400000", "5236419", "16200000", "10800000", None, "300000")] == [90, 90, 270, 180, 0, 0], "Drehung aus Word erkannt")
blatt = open(os.path.join(P, "blatt-und-blattteilstecklinge", "doku.html"), encoding="utf-8").read()
hoch = [int(h) > int(w) for w, h in re.findall(r'width="(\d+)" height="(\d+)"', blatt)]
pruef(sum(hoch) >= 4, f"Blattstecklinge: gedrehte Fotos stehen aufrecht ({sum(hoch)})")
for e in liste:
    h = open(os.path.join(P, e["slug"], "doku.html"), encoding="utf-8").read()
    for cap in re.findall(r"<figcaption>(.*?)</figcaption>", h, re.S):
        pruef(len(re.sub(r"<[^>]+>", "", cap)) <= 160, f"{e['slug']}: langer Text als Bildunterschrift: {cap[:60]}")
top = next((e for e in liste if e["name"] == "Topfen"), None)
pruef(top and top["kapitel"][0] == "1. Einleitung", "Topfen: erstes Kapitel «1. Einleitung»")
pruef(top and any("Materialliste" in k for k in top["kapitel"]), "Topfen: Materialliste als Kapitel")
th = open(os.path.join(P, "topfen", "doku.html"), encoding="utf-8").read() if top else ""
pruef("<table" in th and "<li>" in th and "<figure" in th, "Topfen: Tabelle, Liste und Bild vorhanden")
print("\n".join(fehler) or "OK t_pw_bauen")
sys.exit(1 if fehler else 0)
