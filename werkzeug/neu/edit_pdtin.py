f="/root/pf/index.html";s=open(f,encoding="utf-8").read()
old='''${merkBox(p)}${facts.length?`<details class="mini"><summary>Steckbrief</summary><dl>${facts.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl></details>`:""}${S.show.has("fotos")?pdtPhotos(p):""}'''
assert old in s
s=s.replace(old,'''${merkBox(p)}${pdtSteck(p,facts)}''',1)
old2='''${merkBox(p)}${S.show.has("fotos")?pdtPhotos(p):""}
<p class="qhint">Morgen kommt eine neue Pflanze.</p>'''
assert old2 in s
s=s.replace(old2,'''${merkBox(p)}${pdtSteck(p,rowsOf(p,k=>S.show.has(k)&&k!=="merk"&&k!=="syn"))}
<p class="qhint">Morgen kommt eine neue Pflanze.</p>''',1)
a=s.index("function pdtRender(focus){")
s=s[:a]+'''/* Steckbrief bei «Pflanze des Tages»: Angaben und darunter die Fotos, erst sichtbar wenn man ihn öffnet */
function pdtSteck(p,facts){
  const ph=S.show.has("fotos")?pdtPhotos(p):"";
  if(!facts.length&&!ph)return "";
  return `<details class="mini"><summary>Steckbrief</summary>${facts.length?`<dl>${facts.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>`:""}${ph}</details>`;
}
'''+s[a:]
open(f,"w",encoding="utf-8").write(s);print("ok")
