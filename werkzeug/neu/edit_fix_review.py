# Fix-Durchgang nach Review: Groq 404 pausieren, Kurz-Limit enger, tote Claude-Fotoprüfung löschen
import re
f="/home/claude/repo/werkzeug/ai_worker.py"; s=open(f,encoding="utf-8").read()
o='  if (r.status === 401 || r.status === 403) throw Object.assign(new Error("Groq " + r.status), { pauseMs: 36e5 });'
assert s.count(o)==1
s=s.replace(o,o+'\n  if (r.status === 404 || r.status === 410) throw Object.assign(new Error("Groq " + r.status), { pauseMs: 216e5 }); // Modell weg: 6 Std.',1)
o2='const istKurzLimit = e => /limit|quota|429|capacity|3040/i.test(String(e && e.message || e));'
assert s.count(o2)==1
s=s.replace(o2,'const istKurzLimit = e => /\\b429\\b|capacity|3040|rate.?limit|too many requests/i.test(String(e && e.message || e));',1)
open(f,"w",encoding="utf-8").write(s)
p="/root/pf/index.html"; t=open(p,encoding="utf-8").read()
# wkVerify: Claude-Zweig weg (Claude-Seiten prüfen keine Internet-Fotos mehr)
a=t.index("  if(SAMPLE){\n    let lim=null;try{lim=await SAMPLE.limits()}catch(e){}\n    if(!lim||!lim.images)return null;\n    const blobs=")
b=t.index("    return out;\n  }\n  return null;\n}\n",a)+len("    return out;\n  }\n")
t=t[:a]+t[b:]
t=t.replace("/* Prüfen, was ein Foto zeigt. Öffentliche Seite: eigener Cloudflare-Dienst (/api/fotos-pruefen). Claude-Seite: Claude schaut die Fotos an. */","/* Prüfen, was ein Foto zeigt: über das Foto-Gedächtnis der öffentlichen Seite (/api/fotos-pruefen). Claude-Seiten zeigen keine Internet-Fotos. */",1)
# kkAsk: Claude-Zweig weg
a=t.index("  if(SAMPLE){\n    let lim=null;try{lim=await SAMPLE.limits()}catch(e){}if(!lim||!lim.images)return null;\n    const res=[];")
b=t.index("    return res}\n",a)+len("    return res}\n")
t=t[:a]+t[b:]
# kkQ wird nicht mehr gebraucht
m=re.search(r"const kkQ=\(la,k,n\)=>`[^`]*`;\n",t); assert m and t.count("kkQ(")==1
t=t[:m.start()]+t[m.end():]
assert "kkQ" not in t
open(p,"w",encoding="utf-8").write(t)
print("ok")
