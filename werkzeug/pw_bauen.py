# Wandelt Josuas Lerndokus (werkzeug/lerndokus/*.docx) in Webseiten-Stücke um.
# Aufruf im Josua-Repo: python3 werkzeug/pw_bauen.py [--ohne-pdf]
# Ergebnis: pflanzenwerk/liste.json und pflanzenwerk/<slug>/{doku.html, bN.jpg, <slug>.docx, <slug>.pdf}
# Neue Version einer Lerndoku: die .docx in werkzeug/lerndokus/ ersetzen und dieses Skript laufen lassen.
import glob, html, io, json, os, re, shutil, subprocess, sys, tempfile
import docx
from docx.oxml.ns import qn
from PIL import Image, ImageOps

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QUELLE = os.path.join(R, "werkzeug", "lerndokus")
ZIEL = os.path.join(R, "pflanzenwerk")

# Dateiname (ohne «Lerndoku_») -> (Anzeigename, Herkunft, Reihenfolge)
NAMEN = {
    "Saeen_und_Keimarten": ("Säen und Keimarten", "Lerndoku"),
    "Vegetative_Vermehrung": ("Vegetative Vermehrung (Kopf- und Triebteilstecklinge)", "Lerndoku"),
    "Blatt_und_Blattteilstecklinge": ("Blatt- und Blattteilstecklinge", "Schulauftrag"),
    "Topfen": ("Topfen", "Lerndoku"),
    "Rabatten_bepflanzen": ("Rabatten bepflanzen", "Lerndoku"),
    "Gefaesse_bepflanzen": ("Gefässe bepflanzen", "Lerndoku"),
    "Pflanzenschutz_mit_Nuetzlingen": ("Pflanzenschutz mit Nützlingen", "Lerndoku"),
    "Pflanzenschutzmittel_spritzen": ("Pflanzenschutzmittel spritzen", "Lerndoku"),
    "Giessen_und_Duengen": ("Giessen und Düngen", "Lerndoku"),
    "Pinzieren": ("Pinzieren", "Lerndoku"),
    "Ruecken": ("Rücken", "Lerndoku"),
    "Pflanzen_ueberwintern": ("Pflanzen überwintern", "Lerndoku"),
    "Kulturablauf_Pelargonien": ("Kulturablauf Pelargonien", "Schulauftrag"),
}
REIHE = list(NAMEN)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import titelbilder
# gezeichnete Titelbilder (werkzeug/titelbilder.py), alle im gleichen Stil
TITEL = {k: (g, f(), t) for k, (slug, g, f, t) in zip(REIHE, titelbilder.BILDER)}

def slug_von(name):
    s = name.lower()
    for a, b in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("ß", "ss")):
        s = s.replace(a, b)
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", s)).strip("-")

def drehung_grad(rot):
    """Word dreht Bilder mit rot (60000 = 1 Grad, im Uhrzeigersinn). Auf 90er-Schritte gerundet, wenn es fast passt."""
    if not rot:
        return 0
    g = (int(rot) / 60000) % 360
    n = round(g / 90) * 90 % 360
    return n if abs(g - round(g / 90) * 90) <= 5 else 0

def esc(t):
    return html.escape(t, quote=True)

def kapitel_id(text, gesehen):
    b = slug_von(text) or "k"
    i, k = b, 2
    while i in gesehen:
        i, k = f"{b}-{k}", k + 1
    gesehen.add(i)
    return i

class Doku:
    def __init__(self, pfad, slug, name):
        self.d = docx.Document(pfad)
        self.slug, self.name = slug, name
        self.bilder = {}   # rId -> Dateiname
        self.ordner = os.path.join(ZIEL, slug)
        self.ids = set()
        self.kapitel, self.text = [], []

    def bild(self, rid, alt, emu=None, grad=0):
        key = (rid, grad)
        if key not in self.bilder:
            teil = self.d.part.related_parts.get(rid)
            if teil is None:
                return ""
            im = Image.open(io.BytesIO(teil.blob))
            im = ImageOps.exif_transpose(im).convert("RGB")
            if grad:
                im = im.rotate(-grad, expand=True)
            im.thumbnail((1100, 1100))
            n = f"b{len(self.bilder) + 1}.jpg"
            im.save(os.path.join(self.ordner, n), "JPEG", quality=82, optimize=True, progressive=True)
            self.bilder[key] = (n, im.size)
        n, (w, h) = self.bilder[key]
        # angezeigt so gross wie in Word (1 Pixel = 9525 EMU), höchstens so breit wie die Textspalte
        bw = round(emu[0] / 9525) if emu and emu[0] else w
        bw = max(40, min(bw, 620)); bh = round(bw * h / w)
        return f'<img src="/pflanzenwerk/{self.slug}/{n}" alt="{esc(alt)}" width="{bw}" height="{bh}" loading="lazy">'

    def runs_html(self, p):
        out = []
        for r in p.runs:
            t = r.text
            if not t:
                continue
            t = esc(t)
            if r.bold:
                t = f"<strong>{t}</strong>"
            elif r.italic:
                t = f"<em>{t}</em>"
            out.append(t)
        return "".join(out).strip()

    def bilder_in(self, el, alt):
        res = []
        for dr in el.iter(qn("w:drawing")):
            ex = dr.find(".//" + qn("wp:extent"))
            emu = (int(ex.get("cx") or 0), int(ex.get("cy") or 0)) if ex is not None else None
            xf = dr.find(".//" + qn("a:xfrm"))
            grad = drehung_grad(xf.get("rot")) if xf is not None else 0
            if emu and grad in (90, 270):
                emu = (emu[1], emu[0])
            for blip in dr.iter(qn("a:blip")):
                rid = blip.get(qn("r:embed"))
                b = self.bild(rid, alt, emu, grad) if rid else ""
                if b:
                    res.append(b)
        return res

    def beschreibung(self, el):
        for dp in el.iter(qn("wp:docPr")):
            d = (dp.get("descr") or "").strip()
            if d:
                return d
        return ""

    def absatz(self, p):
        """Gibt (art, html, text) zurück; art in h1,h2,li,cap,fig,p,leer."""
        stil = p.style.name if p.style is not None else ""
        txt = p.text.strip()
        imgs = self.bilder_in(p._p, self.beschreibung(p._p) or self.name)
        if imgs:
            return "fig", "".join(imgs), txt
        if not txt:
            return "leer", "", ""
        inhalt = self.runs_html(p) or esc(txt)
        if stil == "Heading 1":
            return "h1", txt, txt
        if stil == "Heading 2":
            return "h2", txt, txt
        if stil.startswith("List") or (p._p.pPr is not None and p._p.pPr.numPr is not None):
            return "li", inhalt, txt
        if stil == "Caption":
            return "cap", inhalt, txt
        return "p", inhalt, txt

    def tabelle(self, t):
        hat_bilder = bool(list(t._tbl.iter(qn("a:blip"))))
        zeilen = []
        for zi, row in enumerate(t.rows):
            zellen, gesehen = [], set()
            for c in row.cells:
                if id(c._tc) in gesehen:
                    continue
                gesehen.add(id(c._tc))
                teile, liste = [], []
                for p in c.paragraphs:
                    art, h, txt = self.absatz(p)
                    if txt:
                        self.text.append(txt)
                    if art == "li":
                        liste.append(f"<li>{h}</li>")
                        continue
                    if liste:
                        teile.append("<ul>" + "".join(liste) + "</ul>"); liste = []
                    if art == "fig":
                        teile.append(h + (f"<span class=\"pw-cap\">{esc(txt)}</span>" if txt else ""))
                    elif art == "cap":
                        teile.append(f'<span class="pw-cap">{h}</span>')
                    elif art != "leer":
                        teile.append(h if len(c.paragraphs) == 1 else f"<p>{h}</p>")
                if liste:
                    teile.append("<ul>" + "".join(liste) + "</ul>")
                tag = "th" if zi == 0 and not hat_bilder else "td"
                zellen.append(f"<{tag}>{''.join(teile)}</{tag}>")
            if re.sub(r"<[^>]+>|\s", "", "".join(zellen)) or "<img" in "".join(zellen):
                zeilen.append("<tr>" + "".join(zellen) + "</tr>")
        if not zeilen:
            return ""
        klasse = "pw-bildreihe" if hat_bilder else "pw-tabelle"
        return f'<div class="pw-tw"><table class="{klasse}">' + "".join(zeilen) + "</table></div>"

    def bauen(self):
        os.makedirs(self.ordner, exist_ok=True)
        for f in glob.glob(os.path.join(self.ordner, "b*.jpg")):
            os.remove(f)
        body = self.d.element.body
        teile, liste, gestartet = [], [], False
        letzte_fig = None
        gruppe = []

        def gruppe_zu(cap=""):
            nonlocal gruppe, letzte_fig
            if gruppe:
                teile.append('<figure><div class="pw-bilder">' + "".join(gruppe) + "</div>" + (f"<figcaption>{cap}</figcaption>" if cap else "") + "</figure>")
                letzte_fig = None if cap else len(teile) - 1
                gruppe = []

        def liste_zu():
            nonlocal liste
            if liste:
                teile.append("<ul>" + "".join(liste) + "</ul>")
                liste = []

        for el in body.iterchildren():
            if el.tag == qn("w:p"):
                p = docx.text.paragraph.Paragraph(el, self.d)
                art, h, txt = self.absatz(p)
                if not gestartet:
                    if art != "h1":
                        continue
                    gestartet = True
                if art == "leer":
                    continue
                if art == "fig" and (not txt or len(txt) > 160):
                    # Bild ohne Text, oder Bild mit langem Text im gleichen Absatz: Bild in die Gruppe, Text als normaler Absatz
                    liste_zu(); gruppe.append(h)
                    if not txt:
                        continue
                    gruppe_zu(); self.text.append(txt); teile.append(f"<p>{esc(txt)}</p>"); continue
                if art == "cap" and gruppe:
                    self.text.append(txt); gruppe_zu(h); continue
                gruppe_zu()
                self.text.append(txt)
                if art == "li":
                    liste.append(f"<li>{h}</li>")
                    continue
                liste_zu()
                if art in ("h1", "h2"):
                    i = kapitel_id(h, self.ids)
                    tag = "h2" if art == "h1" else "h3"
                    if art == "h1":
                        self.kapitel.append(h)
                    teile.append(f'<{tag} id="{i}">{esc(h)}</{tag}>')
                    letzte_fig = None
                elif art == "fig":
                    teile.append(f'<figure><div class="pw-bilder">{h}</div><figcaption>{esc(txt)}</figcaption></figure>')
                    letzte_fig = None
                elif art == "cap":
                    if letzte_fig is not None and teile[letzte_fig].endswith("</figure>"):
                        teile[letzte_fig] = teile[letzte_fig][:-9] + f"<figcaption>{h}</figcaption></figure>"
                    elif teile and teile[-1].startswith('<div class="pw-tw"><table class="pw-bildreihe"'):
                        teile.append(f'<p class="pw-cap">{h}</p>')
                    else:
                        teile.append(f'<p class="pw-cap">{h}</p>')
                    letzte_fig = None
                else:
                    teile.append(f"<p>{h}</p>")
                    letzte_fig = None
            elif el.tag == qn("w:tbl") and gestartet:
                liste_zu(); gruppe_zu()
                t = self.tabelle(docx.table.Table(el, self.d))
                if t:
                    teile.append(t)
                letzte_fig = None
        liste_zu(); gruppe_zu()
        frag = "\n".join(teile)
        open(os.path.join(self.ordner, "doku.html"), "w", encoding="utf-8").write(frag + "\n")
        return frag

def pdf_machen(src, ordner, slug):
    with tempfile.TemporaryDirectory() as tmp:
        kopie = os.path.join(tmp, slug + ".docx")
        shutil.copy(src, kopie)
        subprocess.run(["soffice", "--headless", f"-env:UserInstallation=file://{tmp}/lo",
                        "--convert-to", "pdf", "--outdir", tmp, kopie],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=240)
        shutil.copy(os.path.join(tmp, slug + ".pdf"), os.path.join(ordner, slug + ".pdf"))

def main():
    ohne_pdf = "--ohne-pdf" in sys.argv
    dateien = {re.sub(r"^Lerndoku(mentation)?_", "", os.path.basename(f)[:-5]): f
               for f in glob.glob(os.path.join(QUELLE, "*.docx"))}
    unbekannt = sorted(set(dateien) - set(NAMEN))
    if unbekannt:
        sys.exit("Unbekannte Lerndoku (Namen in pw_bauen.py NAMEN eintragen): " + ", ".join(unbekannt))
    os.makedirs(ZIEL, exist_ok=True)
    liste = []
    for key in REIHE:
        if key not in dateien:
            continue
        name, herkunft = NAMEN[key]
        slug = slug_von(name.split(" (")[0])
        d = Doku(dateien[key], slug, name)
        d.bauen()
        shutil.copy(dateien[key], os.path.join(d.ordner, slug + ".docx"))
        if key in TITEL: open(os.path.join(d.ordner, "titel.svg"), "w", encoding="utf-8").write(titelbilder.rahmen(*TITEL[key]))
        pdf = os.path.join(d.ordner, slug + ".pdf")
        if not ohne_pdf or not os.path.isfile(pdf):
            pdf_machen(dateien[key], d.ordner, slug)
        voll = " ".join(t for t in d.text if t)
        liste.append({
            "slug": slug, "name": name, "herkunft": herkunft,
            "titelbild": f"/pflanzenwerk/{slug}/titel.svg" if os.path.isfile(os.path.join(d.ordner, "titel.svg")) else (f"/pflanzenwerk/{slug}/b1.jpg" if d.bilder else None),
            "kapitel": d.kapitel, "text": voll[:8000], "woerter": len(voll.split()),
            "pdf": f"/pflanzenwerk/{slug}/{slug}.pdf", "docx": f"/pflanzenwerk/{slug}/{slug}.docx",
        })
        print(f"{name}: {len(d.kapitel)} Kapitel, {len(d.bilder)} Bilder, {len(voll.split())} Wörter")
    json.dump(liste, open(os.path.join(ZIEL, "liste.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

if __name__ == "__main__":
    main()
