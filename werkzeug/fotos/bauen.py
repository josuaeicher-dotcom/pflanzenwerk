"""Baut kulturfotos.json für beide Seiten aus der Auswahl von Hand (daten/runde*.json, raus*.txt).
Die Reihe mit den Fotos aus der Gärtnerei ist seit 23.12.2026 weg (Wunsch von Josua). In die Datei kommen darum nur noch die Fotos der Gemüse aus NUR, dazu «weg» und «um».
Die ganze Auswahl (1925 Fotos von 457 Pflanzen) bleibt in daten/. Zurückholen: siehe docs/weitermachen.md.
Aufbau: { "v":1, "f": { Pflanze: [[Pfad auf Commons, Breite, Fotograf, Lizenz, Art(+n)], …] }, "nur": [Pflanzen, bei denen die Fotos der Art in die Irre führen], "weg": { Pflanze: [Kennungen] }, "um": { Pflanze: { Kennung: Reihe } } }
Art: g Gewächshaus/Anzucht, v Verkauf/Ernte, t Topf, a in der Gärtnerei, b Garten/Feld, s Sorte aus der Nähe, k Sorte, in der Gärtnerei aufgenommen; n = Name auf dem Bild lesbar (nicht als Frage zeigen).
Aufruf: python3 werkzeug/fotos/bauen.py [Zielordner …]"""
import json,re,sys,os,glob,urllib.parse
D=os.path.dirname(os.path.abspath(__file__)); L=lambda n: json.load(open(os.path.join(D,"daten",n),encoding="utf-8"))
HOCH={"g":6,"v":4,"t":5,"a":4,"b":3,"k":4,"s":3}; REIHE="gvtabks"; MAX=14
LADEN=re.compile(r"nurser(y|ies)|garden cent(er|re)|home depot|hardware|lowe'?s |resort management group|g[aä]rtnerei|plant sale",re.I)   # Aufnahmeort Gärtnerei: a (statt b), k (statt s)
NUR=["Beta vulgaris subsp. vulgaris","Beta vulgaris var. cicla","Brassica oleracea var. botrytis","Brassica oleracea var. capitata","Brassica oleracea var. gongylodes","Brassica oleracea var. italica","Brassica oleracea var. sabauda","Cichorium intybus var. foliosum","Lactuca sativa var. capitata","Lactuca sativa var. crispa"]
def raus(n):
    p=os.path.join(D,n); return {tuple(z.strip().rsplit("|",1)) for z in open(p,encoding="utf-8") if "|" in z and not z.startswith("#")} if os.path.exists(p) else set()
def fnv(s):
    h=2166136261
    for i in range(0,len(b:=s.encode("utf-16-le")),2): h=((h^(b[i]|b[i+1]<<8))*16777619)&0xffffffff
    return format(h,"08x")
def kennung(u):
    m=re.search(r"/commons/(?:thumb/)?[0-9a-f]/[0-9a-f]{2}/([^/?]+)",u); return "c:"+urllib.parse.unquote(m[1]) if m else u.split("?")[0]
def pfad(u):
    m=re.search(r"/commons/(?:thumb/)?([0-9a-f]/[0-9a-f]{2}/[^/?]+)",u); return urllib.parse.unquote(m[1])
def fotograf(a):
    """Nur der Name: Textbausteine von Commons, Zeitstempel, Adressen und Wohnorte weg."""
    a=re.sub(r"\s+"," ",a).strip()
    if re.match(r"^((unknown|anonymous)( (author|photographer))?\s*)+$",re.sub(r"author(?=[Uu]nknown)","author ",a),re.I): return "unbekannt"
    a=re.sub(r"^File:.*?\.(jpe?g|png|tiff?):\s*","",a,flags=re.I); a=re.sub(r"\s*derivative( work)?:?.*$","",a,flags=re.I)
    for m in (r"^No machine-readable author provided\.\s*(.+?) assumed.*$",r"^(?:The )?original uploader was (.+?) at .*$",r"^(?:Another one of my pictures: )?This \w+ (?:was (?:made|taken)|is a work) by (.+?)(?:\.\s.*|\.?$| You must credit.*)",r"^myself \((?:User:)?(.+?)\)$",r"^(Russell E) \(.*$"):
        a=re.sub(m,r"\1",a,flags=re.I)
    a=re.sub(r"^\D{0,20}\(c\)\s*\d{4}\s*|^Cette photo a été prise par ","",a,flags=re.I); a=re.sub(r"^(photo(graph)? )?by ","",a,flags=re.I); a=re.sub(r"^(User|Benutzer|cs):","",a)
    a=re.sub(r"\s+\d\d:\d\d, .*$","",a); a=re.sub(r"\s*\[(\d+|user:.*)\]?.*$","",a); a=re.sub(r"\s*\((talk|category|messages|webseite|d|AD|cs:)\b.*$","",a,flags=re.I)
    a=re.sub(r"\s*\(?\S+@\S+\)?.*$","",a); a=re.sub(r"\s+https?://.*$","",a); a=re.sub(r"\s+-\s+(Wikimedia Commons|103 Million).*$","",a); a=re.sub(r"\s+from [A-Za-zÀ-ž].*$","",a); a=re.sub(r"^Arch\. | - $","",a)
    a=re.sub(r"\. (Location credit|Co-attribution|When reusing|Feel free).*$","",a); a=re.sub(r"^(Kolforn).*$",r"\1",a); a=a.replace("~commonswiki","").replace("Chữ Hán: ","")
    a={"Russell E":"Russell E, rkundalini","Piotrus (Piotr Konieczny aka Prokonsul Piotrus Talk)":"Piotrus (Piotr Konieczny)"}.get(a,a); a=re.sub(r"^Medium69 \(William Croch.*$","Medium69 (William Crochot)",a).strip(" -")
    if not re.search(r"\b\w\.$",a): a=a.rstrip(".")
    return a[:60].strip() if re.search(r"\w",a) else "Wikimedia Commons"
F={}
def dazu(la,x):
    t,u,a,l,w,h,art,d=x; a=fotograf(a)
    P=pfad(u); R=F.setdefault(la,[]);
    if any(r[0]==P for r in R): return
    if art[0] in "bs" and LADEN.search(t+" "+d): art={"b":"a","s":"k"}[art[0]]+art[1:]
    R.append([P,w,a,re.sub(r" (us|rs|jp|ro|fr|at)$","",l),art])
R1,R2=raus("raus.txt"),raus("raus2.txt")
r2=L("runde2.json"); r1=L("runde1.json")["aus"]
for n in sorted(glob.glob(os.path.join(D,"daten","runde[3-9].json"))):
    for la,*x in json.load(open(n,encoding="utf-8"))["liste"]: dazu(la,x)
for la,*x in r2["aus3"]: dazu(la,x)
for la,X in r2["aus"].items():
    for i,x in enumerate(X):
        if (la,str(i)) not in R2: dazu(la,x)
for la,X in r1.items():
    for i,x in enumerate(X):
        if (la,str(i)) not in R1: dazu(la,x)
aus={}
for la,X in F.items():
    nach={k:[x for x in X if x[4][0]==k][:HOCH[k]] for k in REIHE}; Y=[x for k in REIHE for x in nach[k]]
    prod=[x for x in Y if x[4][0] in "gvta"]; rest=[x for x in Y if x[4][0] in "bks"]
    aus[la]=(prod[:MAX-min(5,len(rest))]+rest)[:MAX]
# Nachkontrolle auf den fertigen Bögen: erst nach der Auswahl, damit kein ungesehenes Foto nachrückt
NK=json.load(open(os.path.join(D,"nachkontrolle.json"),encoding="utf-8")); offen={tuple(x[:2]) for k in ("raus","nofrage","art") for x in NK[k]}
for la in list(aus):
    Y=[]
    for x in aus[la]:
        k=[la,x[0].split("/")[-1]]; offen.discard(tuple(k))
        if k in NK["raus"]: continue
        for a in NK["art"]:
            if a[:2]==k: x[4]=a[2]
        if k in NK["nofrage"] and "n" not in x[4]: x[4]+="n"
        Y.append(x)
    if Y: aus[la]=Y
    else: del aus[la]
if offen: sys.exit("Nachkontrolle: nicht gefunden: "+str(sorted(offen)))
weg={};um={}
for c,la,u,t in r2["weg"]: weg.setdefault(la,[]).append(fnv(kennung(u)))
for c,la,u,k in r2["um"]: um.setdefault(la,{})[fnv(kennung(u))]=k
nur=[n for n in NUR if len(aus.get(n,[]))>=2]
o={"v":1,"f":{n:aus[n] for n in sorted(nur)},"nur":nur,"weg":weg,"um":um}
s=json.dumps(o,ensure_ascii=False,separators=(",",":"))
for z in sys.argv[1:] or [os.path.join(D,"..",".."),os.path.join(D,"..","..","..","https-nuria-willi-pflanzenwerk")]: open(os.path.join(z,"kulturfotos.json"),"w",encoding="utf-8").write(s)
import gzip
print("ausgesucht",len(aus),"Pflanzen,",sum(map(len,aus.values())),"Fotos; in der Datei",len(o["f"]),"Gemüse mit",sum(map(len,o["f"].values())),"Fotos;",sum(map(len,weg.values())),"weg;",len(s)//1024,"kB,",len(gzip.compress(s.encode()))//1024,"kB gepackt")
