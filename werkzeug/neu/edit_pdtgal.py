import re,sys
f="/root/pf/index.html";s=open(f,encoding="utf-8").read()
a=s.index("const PDT_WAIT=new Set();");b=s.index("function pdtRender(focus){")
new='''/* Fotos bei «Pflanze des Tages»: gleich wie im Steckbrief einer Karte (eigene Fotos, dann Internet-Fotos mit Reihen) */
function pdtPhotos(p){
  let h="";
  for(const [k,lab] of KINDS){
    const list=(p.imgs||[]).filter(i=>i.k===k);if(!list.length)continue;
    h+=`<section class="gk" data-kind="${k}"><h3>${lab} <span class="n">${list.length}</span></h3><div class="gal">${list.map(im=>`<figure><img src="/_blob/${im.id}" alt="Foto von ${esc(p.la)}: ${esc(KIND_L[im.k])}" loading="lazy"></figure>`).join("")}</div></section>`;
  }
  if(!p.deleted)h+=`<section class="gk wk" data-wiki="${esc(p.id)}"><h3>Fotos aus dem Internet</h3><p class="gnone">Fotos werden gesucht und geprüft …</p></section>`;
  return h?`<div class="gals pdt-gals">${h}</div>`:"";
}
'''
s=s[:a]+new+s[b:]
# move photos to the bottom (after Steckbrief / Merkhilfe), before the hint line
s=s.replace('''${S.show.has("fotos")?pdtPhotos(p):""}${merkBox(p)}
<p class="qhint">Morgen kommt eine neue Pflanze.</p>''','''${merkBox(p)}${S.show.has("fotos")?pdtPhotos(p):""}
<p class="qhint">Morgen kommt eine neue Pflanze.</p>''',1)
old='''${S.show.has("fotos")?pdtPhotos(p):""}${merkBox(p)}${facts.length?`<details class="mini"><summary>Steckbrief</summary><dl>${facts.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl></details>`:""}'''
assert old in s
s=s.replace(old,'''${merkBox(p)}${facts.length?`<details class="mini"><summary>Steckbrief</summary><dl>${facts.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl></details>`:""}${S.show.has("fotos")?pdtPhotos(p):""}''',1)
# wkScan also fills the Pflanze-des-Tages box
o='document.querySelectorAll("#list .p.open [data-wiki]:not([data-done])")'
assert o in s
s=s.replace(o,'document.querySelectorAll("#list .p.open [data-wiki]:not([data-done]), #pdt [data-wiki]:not([data-done])")',1)
# old css
s=re.sub(r'\.pdt-ph\{[^\n]*\n\.pdt-ph figure[^\n]*\n\.pdt-ph img[^\n]*\n\.pdt-ph figcaption[^\n]*\n','.pdt-gals{margin-top:14px}\n',s,1)
assert ".pdt-gals{" in s and "pdt-ph" not in s
open(f,"w",encoding="utf-8").write(s);print("ok")
