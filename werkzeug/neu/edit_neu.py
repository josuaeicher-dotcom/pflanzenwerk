"""Neue Funktionen in die grüne Quelle: Namen erklärt (Merkhilfe), Familien, Neophyten, Teilen per Link,
Karteikarten, Fotos für unterwegs, «Stimmt etwas nicht?» mit KI, Farbwahl. Aufruf: python3 edit_neu.py quelle.html"""
import sys, json
p=sys.argv[1]; s=open(p,encoding='utf-8').read(); W='/home/claude/work/'
assert 'CHK-SHARED' not in s, 'schon eingebaut'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:80],s.count(a)); s=s.replace(a,b)
data=open(W+'neu/data.js',encoding='utf-8').read()
data=data.replace('__EP__',json.dumps(json.load(open(W+'ep.json',encoding='utf-8')),ensure_ascii=False,separators=(',',':')))
data=data.replace('__FAM__',json.dumps(json.load(open(W+'fam.json',encoding='utf-8')),ensure_ascii=False,separators=(',',':')))
neo=json.load(open(W+'neo.json',encoding='utf-8'));neo={k:neo[k] for k in 'vki'}
data=data.replace('__NEO__',json.dumps(neo,ensure_ascii=False,separators=(',',':')))
# 1) Daten früh (vor dem ersten Zeichnen)
a='const giftig=p=>/giftig/i.test(String(p.bes||"").replace(/ungiftig|nicht\\s+giftig/gi,""));\n'
rep(a,a+data+'\n')
# 2) Merkhilfe: eigener Merksatz + Namen erklärt
rep('function merkBox(p){return p&&p.merk&&S.show.has("merk")?`<div class="merk"><b>Merkhilfe</b><p>${esc(p.merk)}</p></div>`:""}',
 'function merkBox(p){if(!p||!S.show.has("merk"))return "";const nh=nameHelp(p);if(!p.merk&&!nh.length)return "";\n  return `<div class="merk">${p.merk?`<b>Merkhilfe</b><p>${esc(p.merk)}</p>`:""}${nh.length?`<b${p.merk?\' class="nh"\':""}>Name erklärt</b><p>${nh.map(([a,b])=>`<i>${esc(a)}</i> = ${esc(b)}`).join("<br>")}</p>`:""}</div>`}')
rep('  if(vis("merk")&&p.merk)rows.push(["Merkhilfe",p.merk]);\n',
    '  if(vis("bes")){const n=neoOf(p);if(n)rows.push(["Neophyt",NEO_L[n.c][1]])}\n  if(vis("merk")&&p.merk)rows.push(["Merkhilfe",p.merk]);\n  if(vis("merk")){const nh=nameHelpTxt(p);if(nh)rows.push(["Name erklärt",nh])}\n')
# 3) Marke auf der Karte und Filter «Neophyt»
rep("(vis(\"bes\")&&giftig(p)?'<span class=\"pill\">giftig</span>':\"\")",
    "(vis(\"bes\")&&giftig(p)?'<span class=\"pill\">giftig</span>':\"\")+(vis(\"bes\")&&neoOf(p)?`<span class=\"pill neo ${neoOf(p).c}\" title=\"Neophyt\">${NEO_L[neoOf(p).c][0]}</span>`:\"\")")
rep('  if(S.sp.has("g")&&!giftig(p))return false;\n','  if(S.sp.has("g")&&!giftig(p))return false;\n  if(S.sp.has("n")&&!neoOf(p))return false;\n')
rep('const SP={h:"schwierig für mich",g:"giftig",q:"Angabe unsicher",f:"mit Foto"};','const SP={h:"schwierig für mich",g:"giftig",n:"Neophyt (invasiv)",q:"Angabe unsicher",f:"mit Foto"};')
rep('{v:"g",l:"giftig"},{v:"q",l:"Angabe unsicher (?)"}','{v:"g",l:"giftig"},{v:"n",l:"Neophyt (invasiv)"},{v:"q",l:"Angabe unsicher (?)"}')
# 4) «Stimmt etwas nicht?» in jeder geöffneten Karte
rep('  if(acts)acts=`<div class="acts">${acts}</div>`;\n  return acts+dlh+orig+gal};',
    '  if(!p.deleted)acts+=`<button class="btn small" data-act="melden">Stimmt etwas nicht?</button>`;\n  if(acts)acts=`<div class="acts">${acts}</div>`;\n  return acts+dlh+orig+gal};')
rep('  if(btn.dataset.act&&window.editAction)window.editAction(btn.dataset.act,id,btn);\n}',
    '  if(btn.dataset.act==="melden"){meldOpen(id);return}\n  if(btn.dataset.act&&window.editAction)window.editAction(btn.dataset.act,id,btn);\n}')
# 5) Familien-Knopf oben
rep('    <button class="btn" id="listBtn">Meine Listen</button>\n','    <button class="btn" id="listBtn">Meine Listen</button>\n    <button class="btn" id="famBtn">Familien</button>\n')
# 6) Teilen per Link (nur öffentliche Seite)
i=s.index('  const msg=`🌿 ${data.n} teilt ${what1} mit dir.');j=s.index('\n',i)
old=s[i:j]
s=s[:i]+'  const link=window.PK_API&&/^https?:$/.test(location.protocol)?location.origin+location.pathname+"#teilen="+code:"";\n'+old.replace('const msg=`','const msg=link?`🌿 ${data.n} teilt ${what1} mit dir.\\nAntippen zum Übernehmen: ${link}\\n\\nHast du eine eigene Pflanzen-Seite? Dann dort «Meine Listen» → «Übernehmen» öffnen und diese ganze Nachricht einfügen.`:`',1)+s[j:]
# 7) KI-Prüfblock nach dem geteilten KI-Block
rep('/*/AI-SHARED*/\n','/*/AI-SHARED*/\n'+open(W+'neu/chk.js',encoding='utf-8').read())
# 8) CSS
rep('.merk p{margin:2px 0 0;overflow-wrap:anywhere}\n','''.merk p{margin:2px 0 0;overflow-wrap:anywhere}
.merk b.nh{margin-top:8px}
.pill.neo{background:var(--part-soft);color:var(--part)}
.pill.neo.v,.pill.neo.k{background:var(--warn-soft);color:var(--warn)}
.famlist details{border:1px solid var(--line);border-radius:10px;padding:8px 12px;margin:6px 0;background:var(--surface)}
.famlist summary{cursor:pointer;display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline}
.famlist .fl{font:italic 500 1.05rem var(--display)}
.famlist .fn{color:var(--mute);font-size:.9rem}
.famlist .fx{margin:8px 0 4px}
.famlist .fp{font-size:.9rem;margin:4px 0 8px;color:var(--mute)}
.kkf{border:1px solid var(--line);border-radius:10px;margin:8px 0;padding:6px 12px 10px}
.kkf label{display:flex;gap:8px;align-items:center;padding:4px 0;min-height:32px}
.kkf input{width:18px;height:18px;accent-color:var(--accent)}
.ml{display:block;margin:8px 0;font-weight:600}
.ml select,.ml textarea{display:block;width:100%;margin-top:4px;font:inherit;font-weight:400;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink)}
.mld-res{margin-top:10px;padding:10px 12px;border-radius:10px;background:var(--accent-soft)}
.mld-res p{margin:4px 0}
.mld-list{padding:0}.mld-list li{margin:8px 0;padding:8px 10px;border:1px solid var(--line);border-radius:10px;list-style:none}
.offbar{height:8px;border-radius:99px;background:var(--off);overflow:hidden;margin:10px 0}.offbar i{display:block;height:100%;width:0;background:var(--accent)}
''')
# 9) Neuer Code am Schluss, Farbwahl vor </body>
rep('setupPdt();\nbadgeCheck(false);\n','setupPdt();\nbadgeCheck(false);\n'+open(W+'neu/neu.js',encoding='utf-8').read())
k=s.rindex('</body></html>');s=s[:k]+open(W+'neu/farbe.html',encoding='utf-8').read()+s[k:]
open(p,'w',encoding='utf-8').write(s);print('edit_neu ok',len(s))
