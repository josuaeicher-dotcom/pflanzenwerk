"""Karteikarten: selber wählen, welche Angaben auf die Rückseite kommen (wird gemerkt). Aufruf: python3 edit_kkf.py datei"""
import sys
p=sys.argv[1];s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(p,a[:70],s.count(a));s=s.replace(a,b)
rep('let KK=null;\n','''let KK=null;
/* Welche Angaben auf die Rückseite kommen: selber wählen, wird gemerkt (mit Konto auf allen Geräten) */
const KK_F=[["syn","Weitere Namen"],["grp","Gruppe"],["fam","Familie"],["hoehe","Wuchs"],["bluete","Blüte"],["laub","Laub"],["st","Standort"],["boden","Boden"],["verw","Verwendung"],["bes","Besonderes"],["merk","Merkhilfe"],["nh","Name erklärt"]];
function kkFields(){let a=null;try{a=JSON.parse(store.get("pk:kkf")||"null")}catch(e){a=null}
  if(Array.isArray(a))return new Set(a.filter(k=>KK_F.some(f=>f[0]===k)));
  const d=new Set(KK_F.map(f=>f[0]).filter(k=>k!=="syn"&&(k==="nh"?S.show.has("merk"):S.show.has(k))));return d}
''')
rep('function kkHtml(list,front,mode,ph){','function kkHtml(list,front,mode,ph,F){F=F||kkFields();')
rep('''    const rows=rowsOf(p,k=>S.show.has(k)&&k!=="merk").filter(r=>r[0]!=="Auch bekannt als");
    const nh=S.show.has("merk")?nameHelpTxt(p):"";
    const back=`${other}<dl>${rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>${p.merk&&S.show.has("merk")?`<p class="m">Merkhilfe: ${esc(p.merk)}</p>`:""}${nh?`<p class="m">${esc(nh)}</p>`:""}`;''','''    const rows=rowsOf(p,k=>F.has(k)&&k!=="merk");
    const nh=F.has("nh")?nameHelpTxt(p):"";
    const back=`${other}${rows.length?`<dl>${rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>`:""}${p.merk&&F.has("merk")?`<p class="m">Merkhilfe: ${esc(p.merk)}</p>`:""}${nh?`<p class="m">${esc(nh)}</p>`:""}`;''')
rep('''<fieldset class="kkf"><legend>Art</legend>''','''<fieldset class="kkf kkfs"><legend>Auf die Rückseite</legend>${(()=>{const F=kkFields();return KK_F.map(([k,l])=>`<label><input type="checkbox" data-kf="${k}"${F.has(k)?" checked":""}> ${l}</label>`).join("")})()}</fieldset>
<fieldset class="kkf"><legend>Art</legend>''')
rep('<p class="qhint">Die Fotos: zuerst deine eigenen, sonst wählt eine KI unter den geprüften Internet-Fotos das beste aus. Auf der Rückseite stehen die Angaben, die unter «Angaben» eingeschaltet sind.</p>',
    '<p class="qhint">Die Fotos: zuerst deine eigenen, sonst wählt eine KI unter den geprüften Internet-Fotos das beste aus. Deine Wahl für die Rückseite wird gemerkt.</p>')
rep('''  d.querySelectorAll("input").forEach(x=>{if(x.id!=="kkQ")x.addEventListener("change",reset)});''','''  d.querySelectorAll("input").forEach(x=>{if(x.id!=="kkQ")x.addEventListener("change",reset)});
  d.querySelectorAll("[data-kf]").forEach(x=>x.addEventListener("change",()=>store.set("pk:kkf",JSON.stringify([...d.querySelectorAll("[data-kf]:checked")].map(y=>y.dataset.kf)))));''')
rep('KK.html=kkHtml(list,front,mode,ph);','KK.html=kkHtml(list,front,mode,ph,new Set([...d.querySelectorAll("[data-kf]:checked")].map(y=>y.dataset.kf)));')
if '.kkfs' not in s.split('</style>')[0]:
    rep('.kkf{border:1px solid var(--line);','.kkfs{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));column-gap:10px}.kkfs legend{grid-column:1/-1}\n.kkf{border:1px solid var(--line);')
open(p,'w',encoding='utf-8').write(s);print('ok',p)
