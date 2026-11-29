# Task 5: Seite – Teil-Ergebnisse aus dem Foto-Gedächtnis; Claude-Seiten: Hinweis statt (unmöglicher) Internet-Fotos
f="/root/pf/index.html"; s=open(f,encoding="utf-8").read()
def rep(o,n,c=1):
    global s
    assert s.count(o)==c,(o[:70],s.count(o)); s=s.replace(o,n)
# 1) Öffentliche Adresse + Erkennung (früh im Skript, vor jedem Rendern)
fold=s[s.index("const fold="):]; fold=fold[:fold.index("\n")+1]
rep(fold, fold+'''/* Internet-Fotos gehen nur auf der öffentlichen Seite: Claude-Seiten dürfen keine fremden Seiten abfragen und keine fremden Bilder laden.
   PUB_URL = die öffentliche Seite (Nurias Bau setzt ihre Adresse ein). */
const PUB_URL="https://josua-eicher.pflanzenwerk.workers.dev/";
function wkNet(){return !!window.PK_API}
function wkClaude(){return `<section class="gk wk-claude"><h3>Fotos aus dem Internet</h3><p class="gnone">Fotos aus dem Internet gibt es nur auf der öffentlichen Seite, weil Claude-Seiten keine Bilder von fremden Seiten laden dürfen. <a href="${PUB_URL}" target="_blank" rel="noopener">Zur öffentlichen Seite</a></p></section>`}
''')
# 2) Karte und Pflanze des Tages: Hinweis statt Internet-Fotos auf Claude-Seiten
old='if(!p.deleted)h+=`<section class="gk wk" data-wiki="${esc(p.id)}"><h3>Fotos aus dem Internet</h3><p class="gnone">Fotos werden gesucht und geprüft …</p></section>`;'
rep(old,'if(!p.deleted)h+=wkNet()?`<section class="gk wk" data-wiki="${esc(p.id)}"><h3>Fotos aus dem Internet</h3><p class="gnone">Fotos werden gesucht und geprüft …</p></section>`:wkClaude();',2)
# 3) Bearbeiten: Internet-Fotos verwalten nur öffentlich
rep('  if(!p){box.hidden=true;box.innerHTML="";return}\n  box.hidden=false;\n','  if(!p){box.hidden=true;box.innerHTML="";return}\n  box.hidden=false;\n  if(!wkNet()){box.innerHTML=wkClaude();return}\n')
# 4) Karteikarten: auf Claude-Seiten nur eigene Fotos
rep('    if(need.length&&!wkOff(p.id)){\n      const key=p.id+"|"+p.la;','    if(need.length&&!wkOff(p.id)&&wkNet()){\n      const key=p.id+"|"+p.la;')
# 5) Prüfen über das Gedächtnis: «offen» zählen, alles offen = ungeprüft
old5='''    if(res.every(x=>!x))return null;
    const ks=[],qs=[];res.forEach((j,pi)=>parts[pi].forEach((_,i)=>{'''
rep(old5,'''    if(res.every(x=>!x))return null;
    /* offen = noch nicht geprüft (Kontingent leer → Nachtschicht) oder Anfrage fehlgeschlagen: dann nur 1 Tag merken */
    let offen=0;res.forEach((j,pi)=>{offen+=j?(+j.offen||0):parts[pi].length});
    const ks=[],qs=[];res.forEach((j,pi)=>parts[pi].forEach((_,i)=>{''')
old6='    ks.q=qs;return ks;\n  }\n  if(SAMPLE){'
rep(old6,'    if(ks.every(k=>k===null))return null;\n    ks.q=qs;ks.offen=offen;return ks;\n  }\n  if(SAMPLE){')
# 6) Teil-Ergebnis: 1 Tag merken, Reihen mit offenen Fotos aus sicheren Quellen auffüllen
old7='  const out={w:wd.wiki||"",t:ver?Date.now():Date.now()-(WK_DAYS-1)*864e5,v:ver?1:0,pflanze:[],blatt:[],bluete:[]};'
rep(old7,'  const teil=!!(ver&&ver.offen>0);\n  const out={w:wd.wiki||"",t:ver&&!teil?Date.now():Date.now()-(WK_DAYS-1)*864e5,v:ver?1:0,pflanze:[],blatt:[],bluete:[]};')
old8='  for(const [k] of WK_KINDS){const L=out[k].map((x,i)=>[x,i]);L.sort((a,b)=>((b[0].q??-1)-(a[0].q??-1))||a[1]-b[1]);out[k]=L.map(a=>a[0])}\n'
rep(old8,old8+'  /* Teil-Ergebnis: Reihen mit zu wenig geprüften Fotos mit noch offenen Fotos aus sicheren Quellen auffüllen (morgen kommt das geprüfte Ergebnis) */\n  if(teil)cand.forEach((x,i)=>{if(ver[i]==null&&x.z&&out[x.k].length<WK_N)out[x.k].push(clean(x))});\n')
open(f,"w",encoding="utf-8").write(s)
# 7) Nurias Bau: ihre öffentliche Adresse
n="/home/claude/https-nuria-willi-pflanzenwerk/werkzeug/nuria_bauen.py"; t=open(n,encoding="utf-8").read()
if "nuria-willi.pflanzenwerk.workers.dev" not in t:
    o='open(os.path.join(ROOT,"index.html"),"w",encoding="utf-8").write(s);print("ok2")'
    assert t.count(o)==1
    t=t.replace(o,'''PJ,PN='const PUB_URL="https://josua-eicher.pflanzenwerk.workers.dev/"','const PUB_URL="https://nuria-willi.pflanzenwerk.workers.dev/"'
assert s.count(PJ)==1; s=s.replace(PJ,PN)
'''+o,1)
    o2='    open(os.path.join(HERE,"claude_index.html"),"w",encoding="utf-8").write(c);print("claude ok")'
    assert t.count(o2)==1
    t=t.replace(o2,'    assert c.count(PJ)==1; c=c.replace(PJ,PN)\n'+o2,1)
    open(n,"w",encoding="utf-8").write(t)
print("ok")
