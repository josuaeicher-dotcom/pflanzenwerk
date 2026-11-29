"""Pflanze des Tages mit Fotos (ganze Pflanze, Blatt, Blüte): eigene Fotos zuerst, sonst die besten geprüften Internet-Fotos."""
import sys
p=sys.argv[1];s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:70],s.count(a));s=s.replace(a,b)
rep('function pdtRender(focus){','''const PDT_WAIT=new Set();
function pdtPhotos(p){
  const key=p.id+"|"+p.la,o=WK[key]&&Date.now()-WK[key].t<WK_DAYS*864e5?WK[key]:null;
  if(!o&&!wkOff(p.id)&&!PDT_WAIT.has(key)&&navigator.onLine!==false){PDT_WAIT.add(key);wkGet(p).then(()=>{const t=pdtToday();if(t&&t.id===p.id)pdtRender()}).catch(()=>{})}
  const cells=[];
  for(const [k,lab] of WK_KINDS){
    const own=(p.imgs||[]).find(i=>i.k===k);
    if(own){cells.push(`<figure><img src="/_blob/${own.id}" alt="${esc(lab)} von ${esc(p.la)}" loading="lazy"><figcaption>${esc(lab)} · eigenes Foto</figcaption></figure>`);continue}
    const x=o&&!wkOff(p.id)?wkList(p,o,k)[0]:null;
    if(x&&/^https:\\/\\//.test(x.u||""))cells.push(`<figure><a href="${esc(/^https:\\/\\//.test(x.d||"")?x.d:x.u)}" target="_blank" rel="noopener"><img src="${esc(x.u)}" alt="${esc(lab)} von ${esc(p.la)}" loading="lazy"></a><figcaption>${esc(lab)} · Foto: ${esc(x.a)} · ${esc(x.l)}</figcaption></figure>`);
  }
  if(!cells.length)return o||wkOff(p.id)?"":`<p class="qhint pdt-phw">Fotos werden gesucht …</p>`;
  return `<div class="pdt-ph">${cells.join("")}</div>`;
}
function pdtRender(focus){''')
rep('''    body=`<div class="pdt-n">${th?`<img class="thumb" src="/_blob/${th.id}" alt="Foto von ${esc(p.la)}" loading="lazy">`:""}<div><p class="pdt-la"><i>${esc(p.la)}</i></p><p class="pdt-de">${esc(p.de)}</p></div></div>
${merkBox(p)}''','''    body=`<div class="pdt-n"><div><p class="pdt-la"><i>${esc(p.la)}</i></p><p class="pdt-de">${esc(p.de)}</p></div></div>
${S.show.has("fotos")?pdtPhotos(p):""}${merkBox(p)}''')
rep('''${r.typed?`<p class="qhint">Deine Antwort: ${esc(r.typed)}</p>${spellHtml("la",r.typed,spRefs("la",p,"de"))}`:""}${merkBox(p)}
<p class="qhint">Morgen kommt eine neue Pflanze.</p>`;''','''${r.typed?`<p class="qhint">Deine Antwort: ${esc(r.typed)}</p>${spellHtml("la",r.typed,spRefs("la",p,"de"))}`:""}${S.show.has("fotos")?pdtPhotos(p):""}${merkBox(p)}
<p class="qhint">Morgen kommt eine neue Pflanze.</p>`;''')
rep('.merk b.nh{margin-top:8px}\n','''.merk b.nh{margin-top:8px}
.pdt-ph{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0 4px}
.pdt-ph figure{margin:0;min-width:0}.pdt-ph a{display:block;border-radius:10px}
.pdt-ph img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:10px;background:var(--off)}
.pdt-ph figcaption{font-size:.72rem;color:var(--mute);margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
''')
open(p,'w',encoding='utf-8').write(s);print('ok')
