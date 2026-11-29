"""Seite: Qualitätsnote der Foto-Prüfung übernehmen (beste Fotos zuerst, Karteikarten), Foto-Speicher neu (alle Fotos neu prüfen)."""
import sys
p=sys.argv[1];s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:70],s.count(a));s=s.replace(a,b)
rep('const WK_KEY="pkc:wiki7",','const WK_KEY="pkc:wiki8",')
rep('    return j.k.map(x=>x==="pflanze"||x==="blatt"||x==="bluete"||x==="x"?x:null);',
    '    const ks=j.k.map(x=>x==="pflanze"||x==="blatt"||x==="bluete"||x==="x"?x:null);ks.q=Array.isArray(j.q)?j.q.map(x=>typeof x==="number"&&x>=0&&x<=4?x:null):[];return ks;')
rep('''    if(v&&out[v]){out[v].push(clean(x));return}''','''    if(v&&out[v]){const c=clean(x);if(ver.q&&ver.q[i]!=null)c.q=ver.q[i];out[v].push(c);return}''')
rep('''  for(const [k] of WK_KINDS)for(const x of pool[k].slice(WK_CHECK))if(x.z&&out[k].length<WK_POOL)out[k].push(clean(x));
  return out;''','''  /* geprüfte Fotos nach Qualitätsnote der KI (beste zuerst) */
  for(const [k] of WK_KINDS){const L=out[k].map((x,i)=>[x,i]);L.sort((a,b)=>((b[0].q??-1)-(a[0].q??-1))||a[1]-b[1]);out[k]=L.map(a=>a[0])}
  for(const [k] of WK_KINDS)for(const x of pool[k].slice(WK_CHECK))if(x.z&&out[k].length<WK_POOL)out[k].push(clean(x));
  return out;''')
# Karteikarten: Note aus der Prüfung nutzen, KI nur fragen, wenn keine Noten da sind
rep('''        for(const k of need){const u=wkList(p,o,k).slice(0,3).map(x=>x.u).filter(x=>/^https:\\/\\//.test(x||""));if(!u.length)continue;
          const pk=p.la+"|"+k+"|"+u.join(" ");
          if(u.length===1)r[k]=u[0];''','''        for(const k of need){const L3=wkList(p,o,k).slice(0,3).filter(x=>/^https:\\/\\//.test(x.u||"")),u=L3.map(x=>x.u);if(!u.length)continue;
          const pk=p.la+"|"+k+"|"+u.join(" ");
          if(u.length===1)r[k]=u[0];
          else if(L3.some(x=>typeof x.q==="number")){let b=0;L3.forEach((x,i)=>{if((x.q??-1)>(L3[b].q??-1))b=i});r[k]=u[b]}''')
open(p,'w',encoding='utf-8').write(s);print('ok')
