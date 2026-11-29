# Fix-Durchgang (Seite): tote Claude-Fotoprüfung in wkVerify/kkAsk löschen, kkQ-Prompt weg
import re
p="/root/pf/index.html"; t=open(p,encoding="utf-8").read()
a=t.index("  if(SAMPLE){\n    let lim=null;try{lim=await SAMPLE.limits()}catch(e){}\n    if(!lim||!lim.images)return null;\n    const blobs=")
b=t.index("    return out;\n  }\n  return null;\n}\n",a)+len("    return out;\n  }\n")
t=t[:a]+t[b:]
o="/* Prüfen, was ein Foto zeigt. Öffentliche Seite: eigener Cloudflare-Dienst (/api/fotos-pruefen). Claude-Seite: Claude schaut die Fotos an. */"
assert t.count(o)==1
t=t.replace(o,"/* Prüfen, was ein Foto zeigt: über das Foto-Gedächtnis der öffentlichen Seite (/api/fotos-pruefen). Claude-Seiten zeigen keine Internet-Fotos. */",1)
a=t.index("  if(SAMPLE){\n    let lim=null;try{lim=await SAMPLE.limits()}catch(e){}if(!lim||!lim.images)return null;\n    const res=[];")
b=t.index("    return res}\n",a)+len("    return res}\n")
t=t[:a]+t[b:]
m=list(re.finditer(r"const kkQ=\(la,k,n\)=>`[^`]*`;\n",t)); assert len(m)==1
t=t[:m[0].start()]+t[m[0].end():]
assert "kkQ(" not in t and "SAMPLE.json(kkQ" not in t
open(p,"w",encoding="utf-8").write(t); print("ok")
