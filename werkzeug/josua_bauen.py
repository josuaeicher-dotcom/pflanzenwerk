"""Baut Josuas öffentliche Seite (index.html) aus seiner Claude-Seite.
Aufruf: python3 werkzeug/josua_bauen.py <Claude-index.html> [aenderungen.json]
aenderungen.json (optional): Inhalt der Claude-Datenbank «plants» {id: felder}; wird fest in die Pflanzenliste eingebaut.
Wie Nurias Seite: Bearbeiten im Browser, Konto (Firebase, Dokument nutzer/{uid}/daten/josua), Fotos mit Konto.
Farben: werkzeug/josua_stil.py (violett). Die Claude-Seite bekommt die Farben mit: python3 werkzeug/josua_stil.py <Claude-index> <ziel>.
Nach dem Bauen in sw.js die Versionsnummer erhöhen."""
import json,re
import sys,os
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(HERE)
s=open(sys.argv[1],encoding="utf-8").read()
# Kopf der App (Manifest usw.) von Josuas Netlify-Version entfernen, falls vorhanden
if '<link rel="manifest"' in s:
    a=s.index('<link rel="manifest"');b=s.index("<title>");s=s[:a]+s[b:]
# eingebaute Änderungen aus Josuas Claude-Version nicht übernehmen
s=re.sub(r"/\*BAKED\*/.*?/\*/BAKED\*/\nlet OV=new Map\(Object\.entries\(BAKED_OV\)\),ALL=\[\];","let OV=new Map(),ALL=[];",s,count=1,flags=re.S)
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,(old[:90],s.count(old)); s=s.replace(old,new)
m=re.search(r'const BASE=(\[.*?\]);\n',s,flags=re.S);B=json.loads(m.group(1))
if len(sys.argv)>2:
    ov=json.load(open(sys.argv[2],encoding="utf-8"));byid={p["id"]:p for p in B}
    for pid,d in ov.items():
        if not isinstance(d,dict):continue
        if d.get("deleted"):B=[p for p in B if p["id"]!=pid];continue
        f={k:v for k,v in d.items() if k not in("imgs","deleted")}
        if pid in byid:byid[pid].update(f)
        elif isinstance(f.get("la"),str):
            n={"id":pid,"la":"","de":"","syn":[],"fam":"","typ":"Staude","tags":[],"hoehe":"","farben":[],"bluete":None,"laub":"","st":"S","boden":"","verw":"","bes":"","orig":None};n.update(f);B.append(n)
s=s[:m.start()]+"const BASE="+json.dumps(B,ensure_ascii=False,separators=(",",":")).replace("</","<\\/")+";\n"+s[m.end():]
# Speicher-Schlüssel eigen (falls je auf gleicher Adresse wie Josuas Seite)
# Fotos: liegen im Konto (Firebase-Datenbank), Bildadressen über blobSrc()
s,nb=re.subn(r'/_blob/\$\{([^}]+)\}',lambda m:'${blobSrc('+m.group(1)+')}',s)
assert nb>=5,nb
# Lokaler Speicher statt Claude-Datenbank: jede Person bearbeitet auf ihrem Gerät
old_start=s.index('if(window.claude&&typeof window.claude.use==="function"){')
old_end=s.index('}\n',s.index('window.claude.use("downloads")'))+2
s=s[:old_start]+r'''/* Ohne Konto: Änderungen werden auf diesem Gerät im Browser gespeichert (Schlüssel pk:ov). */
const OV_KEY="pk:ov";
function ovLoad(){try{const o=JSON.parse(store.get(OV_KEY)||"{}");return o&&typeof o==="object"&&!Array.isArray(o)?o:{}}catch(e){return {}}}
db={collection(){return {
  onSnapshot(cb){const o=ovLoad();cb({docs:Object.keys(o).map(id=>({id,data:()=>o[id]}))})},
  doc(id){return {
    async set(d){const o=ovLoad();o[id]=d;store.set(OV_KEY,JSON.stringify(o));if(store.get(OV_KEY)===null)throw new Error("Der Browser erlaubt kein Speichern.")},
    async delete(){const o=ovLoad();delete o[id];store.set(OV_KEY,JSON.stringify(o))}
  }}
}}};
canEdit=true;
dl={async save({filename,data}){const u=URL.createObjectURL(data),a=document.createElement("a");a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}};
subscribe();gate();
/* Sichern und Laden: alles, was auf diesem Gerät gespeichert ist (Änderungen, Listen, Lernstand, Lernplan, Einstellungen) als Datei */
function backupData(){const o={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith("pk:"))o[k]=localStorage.getItem(k)}}catch(e){}return o}
async function backupSave(){
  const o={app:"pflanzenkenntnisse",v:1,t:new Date().toISOString(),data:backupData()};
  const d=new Date(),f="Pflanzen-Sicherung-"+d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")+".json";
  await dl.save({filename:f,data:new Blob([JSON.stringify(o)],{type:"application/json"})});
  store.set("pk:lastbackup",String(Date.now()));syncBackup();toast("Sicherung gespeichert: "+f);
}
function backupLoad(file){
  const r=new FileReader();
  r.onload=()=>{
    let o;try{o=JSON.parse(r.result)}catch(e){toast("Diese Datei ist keine Sicherung.");return}
    if(!o||o.app!=="pflanzenkenntnisse"||!o.data||typeof o.data!=="object"){toast("Diese Datei ist keine Sicherung dieser Seite.");return}
    const keys=Object.keys(o.data).filter(k=>k.startsWith("pk:")&&typeof o.data[k]==="string");
    const d={};keys.forEach(k=>d[k]=o.data[k]);
    pkAllesErsetzen(d,"import").catch(()=>toast("Laden hat nicht geklappt."));
  };
  r.readAsText(file);
}
function syncBackup(){
  const el=$("bkInfo");if(!el)return;
  const t=+store.get("pk:lastbackup")||0,n=Object.keys(ovLoad()).length;
  el.textContent=(n?n+(n===1?" Pflanze geändert. ":" Pflanzen geändert. "):"")+(t?"Letzte Sicherung: "+new Date(t).toLocaleDateString("de-CH")+".":"Noch nie gesichert.");
}
$("bkSave").onclick=backupSave;
$("bkLoad").onclick=()=>{if(!armBk($("bkLoad")))return;$("bkFile").click()};
$("bkFile").onchange=e=>{const f=e.target.files&&e.target.files[0];e.target.value="";if(f)backupLoad(f)};
function armBk(b){if(b.dataset.arm==="1"){b.dataset.arm="";b.textContent="Sicherung laden";return true}b.dataset.arm="1";b.textContent="Ersetzt alles auf diesem Gerät. Nochmals tippen";setTimeout(()=>{if(b.dataset.arm==="1"){b.dataset.arm="";b.textContent="Sicherung laden"}},5000);return false}
syncBackup();
'''+s[old_end:]
# Abschnitt «Deine Daten» unten
rep('<p class="foot" id="foot">','''<section class="bk" aria-labelledby="bkT"><h2 id="bkT">Meine Daten</h2>
<p>Deine Änderungen, Listen und dein Lernstand werden nur hier auf diesem Gerät im Browser gespeichert. Sichere sie ab und zu als Datei. Mit «Sicherung laden» holst du sie zurück, auch auf ein anderes Gerät.</p>
<div class="row"><button type="button" class="btn primary" id="bkSave">Sicherung speichern</button><button type="button" class="btn" id="bkLoad">Sicherung laden</button><input type="file" id="bkFile" accept=".json,application/json" hidden></div>
<p class="fhint" id="bkInfo"></p></section>
<p class="foot" id="foot">''')
rep("toast(\"Gespeichert.\",1)","toast(\"Gespeichert. Denk ab und zu an «Sicherung speichern» (ganz unten).\",1);syncBackup()")
s=s.replace('</style>\n<main>','.bk{margin-top:28px;padding:14px 16px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}\n.bk h2{font:500 1.25rem/1.2 var(--display);margin:0 0 6px}\n.bk p{margin:0 0 10px;color:var(--mute);font-size:.92rem}\n.bk .fhint{margin:8px 0 0}\n</style>\n<main>',1)
s=s.replace('Fotos lädst du in der geöffneten Pflanzenkarte hoch (man sieht sie nur, wenn man angemeldet ist).','Fotos lädst du in der geöffneten Pflanzenkarte hoch. Dafür musst du angemeldet sein.')
# PWA
head='''<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="theme-color" content="#2a6849">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Pflanzen">
<script>if("serviceWorker" in navigator&&location.protocol.startsWith("http"))addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));</script>
'''
k=s.index("</head>");s=s[:k]+head+s[k:]   # in den <head>, sonst zeigt Edge kein Tab-Symbol
open(os.path.join(ROOT,"index.html"),"w",encoding="utf-8").write(s);print("ok",len(s))
s=open(os.path.join(ROOT,"index.html"),encoding="utf-8").read()
def rep2(old,new):
    global s
    assert s.count(old)==1,(old[:80],s.count(old)); s=s.replace(old,new)
if 'id="tools"' not in s: rep2('a=document.createElement("button");a.id="addBtn";a.className="btn primary";','a=document.createElement("button");a.id="addBtn";a.className="btn small";')
if 'id="tools"' not in s: rep2('t=document.createElement("button");t.id="trashBtn";t.className="btn";','t=document.createElement("button");t.id="trashBtn";t.className="btn small";')
if 'id="tools"' not in s: rep2('const row=document.querySelector(".hero .row");row.prepend(t);row.prepend(a);','const row=$("tools");row.prepend(t);row.prepend(a);')
if 'id="tools"' not in s: rep2('    <button class="btn" id="csvBtn" hidden>Als Excel-Datei speichern</button>\n    <button class="btn" id="wordBtn" hidden>Als Word-Datei speichern</button>\n','')
if 'id="tools"' not in s: rep2('</header>\n','</header>\n<div class="row tools" id="tools"><button class="btn small" id="csvBtn" hidden>Als Excel-Datei speichern</button><button class="btn small" id="wordBtn" hidden>Als Word-Datei speichern</button></div>\n')
if 'id="tools"' not in s: s=s.replace('</style>\n<main>','.tools{margin:0 0 6px}\n</style>\n<main>',1)
# Konto (Firebase): Knopf, Dialog, Info und Code
def rep3(o,n):
    global s
    assert s.count(o)==1,(o[:60],s.count(o)); s=s.replace(o,n)
rep3('<button class="btn" id="listBtn">Meine Listen</button>','<button class="btn" id="listBtn">Meine Listen</button>\n    <button class="btn konto" id="kontoBtn">Konto</button>')
rep3('<p class="fhint" id="bkInfo"></p></section>','<p class="fhint" id="bkInfo"></p><p class="fhint" id="kontoInfo"></p></section>')
# «Meine Daten» (Sicherung) aus dem Seitenende in das Fenster «Konto und Daten» oben rechts
a=s.index('<section class="bk" aria-labelledby="bkT">');e=s.index('</section>',a)+len('</section>')
bk=s[a:e].replace('<h2 id="bkT">Meine Daten</h2>','<h3 id="bkT">Sicherung als Datei</h3>');s=s[:a]+s[e:]
rep3('<div class="sheet" id="sheet" hidden','<div class="sheet" id="konto" hidden role="dialog" aria-modal="true" aria-labelledby="kontoTitle"><div class="card qz" id="kontoCard"><div id="kontoDyn"></div>'+bk+'<div class="qnav"><button type="button" class="btn" data-k="close">Schliessen</button></div></div></div>\n<div class="sheet" id="sheet" hidden')
rep3('Deine Änderungen, Listen und dein Lernstand werden nur hier auf diesem Gerät im Browser gespeichert. Sichere sie ab und zu als Datei. Mit «Sicherung laden» holst du sie zurück, auch auf ein anderes Gerät.','Ohne Anmeldung werden deine Änderungen, Listen und dein Lernstand nur hier auf diesem Gerät gespeichert. Mit «Anmelden» (oben) ist alles online im Konto und auf allen Geräten gleich. Eine Sicherung als Datei geht zusätzlich immer.')
rep3('toast("Gespeichert. Denk ab und zu an «Sicherung speichern» (ganz unten).",1)','toast(fbUser?"Gespeichert, auch in deinem Konto.":"Gespeichert. Denk ab und zu an «Sicherung speichern» (ganz unten).",1)')
rep3('syncBackup();\n',"syncBackup();\n"+open(os.path.join(HERE,"abgleich.js"),encoding="utf-8").read()+"\n"+open(os.path.join(HERE,"konto.js"),encoding="utf-8").read().replace('const KONTO_DOK="pflanzen";','const KONTO_DOK="josua";')+"\n"+open(os.path.join(HERE,"fotos.js"),encoding="utf-8").read()+"\n"+open(os.path.join(HERE,"pflanzenwerk.js"),encoding="utf-8").read()+"\n"+open(os.path.join(HERE,"aussehen.js"),encoding="utf-8").read()+"\n")
s=s.replace('#kontoBtn{','#kontoBtnX{')
s=s.replace('</style>\n<main>','#kontoCard .bk{margin-top:18px;padding:14px 0 0;border:0;border-top:1px solid var(--line);border-radius:0;background:none}\n#kontoCard .bk h3{font:500 1.15rem/1.2 var(--display);margin:0 0 6px}\n#kontoDyn .qrow{margin-top:10px}\n.hero{position:relative}\n#kontoBtn{font-weight:600;border-color:var(--accent);color:var(--accent)}\n#kontoBtn.in{background:var(--accent);color:var(--accent-ink)}\n@media (min-width:700px){.hero>.row{align-self:flex-start;margin-top:4px}}\n@media (max-width:699px){#kontoBtn{position:absolute;top:22px;right:0;padding:6px 12px;font-size:.92rem}.hero h1{padding-right:104px}}\n</style>\n<main>',1)
s=s.replace('(ganz unten)','(oben rechts bei «Konto»)')
s=s.replace('Ohne Anmeldung werden deine Änderungen, Listen und dein Lernstand nur hier auf diesem Gerät gespeichert. Mit «Anmelden» (oben) ist alles online im Konto und auf allen Geräten gleich. Eine Sicherung als Datei geht zusätzlich immer.','Zusätzlich zum Konto kannst du alles (Änderungen, Listen, Lernstand) als Datei sichern und später wieder laden, auch auf einem anderen Gerät.')
s=s.replace('"daten","pflanzen"','"daten","josua"')
assert '"daten","josua"' in s
sys.path.insert(0,HERE)
import josua_stil
s=josua_stil.apply(s)
# öffentliche Seite: Endpunkt für «Angaben automatisch ausfüllen» und Foto-Prüfung (sonst fehlen beide)
if 'window.PK_API="/api/angaben"' not in s: s=s.replace("<script>",'<script>window.PK_API="/api/angaben";</script><script>',1)
# Pflanzenwerk: Josuas Lerndokus (pflanzenwerk/liste.json, gebaut mit werkzeug/pw_bauen.py)
if 'window.PW_LISTE=' not in s: s=s.replace("<script>",'<script>window.PW_LISTE="/pflanzenwerk/liste.json";</script><script>',1)
open(os.path.join(ROOT,"index.html"),"w",encoding="utf-8").write(s);print("ok2")
