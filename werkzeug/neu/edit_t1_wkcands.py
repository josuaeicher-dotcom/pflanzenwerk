# Task 1: Nachschlage-Code als Block /*WK-LOOKUP*/ teilbar machen, wkCands aus wkLookup herauslösen (ohne Verhaltensänderung)
f="/root/pf/index.html";s=open(f,encoding="utf-8").read()
j_line=s[s.index("async function wkJson(u){"):]
j_line=j_line[:j_line.index("\n")+1]
who=s.index("const wkWho=")
assert s.count(j_line)==1 and s.index(j_line)>who
s=s.replace(j_line,"",1)
s=s[:who]+j_line+"/*WK-LOOKUP*/\n"+s[who:]
a=s.index("async function wkLookup(la,typ){")
b=s.index("  /* KI schaut jedes Foto an: Ganze Pflanze / Blatt / Blüte / anderes */")
body=s[a:b]
assert body.count("const E=")==1
new_c=body.replace("async function wkLookup(la,typ){","/* Kandidaten je Reihe sammeln (ohne KI) – auch der Worker braucht das für die Nachtschicht */\nasync function wkCands(la){",1)+"  return {wd,pool,cand};\n}\n/*/WK-LOOKUP*/\nasync function wkLookup(la,typ){\n  const {wd,pool,cand}=await wkCands(la);\n"
s=s[:a]+new_c+s[b:]
open(f,"w",encoding="utf-8").write(s);print("ok")
