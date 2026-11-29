"""Fotos: mehr Fotos prüfen (10 je Reihe, in Paketen à 12), ungeprüfte Reserve nur noch, wenn gar keine KI-Prüfung möglich war."""
import sys
p=sys.argv[1];s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:70],s.count(a));s=s.replace(a,b)
rep('WK_POOL=18,WK_CHECK=7;','WK_POOL=18,WK_CHECK=10;')
rep('''    if(Date.now()<WK_VLIM)return null;
    const r=await fetch("/api/fotos-pruefen",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({la,typ:typ||"",u:cand.map(x=>x.u),k:cand.map(x=>x.k),z:cand.map(x=>x.z?1:0)})});
    if(r.status===429)WK_VLIM=Date.now()+36e5;
    if(!r.ok)return null;
    const j=await r.json();if(!Array.isArray(j.k)||j.k.length!==cand.length)return null;
    const ks=j.k.map(x=>x==="pflanze"||x==="blatt"||x==="bluete"||x==="x"?x:null);ks.q=Array.isArray(j.q)?j.q.map(x=>typeof x==="number"&&x>=0&&x<=4?x:null):[];return ks;''','''    if(Date.now()<WK_VLIM)return null;
    /* in Paketen à 12 Fotos (der Dienst darf pro Anfrage nur eine begrenzte Zahl Bilder laden) */
    const parts=[];for(let i=0;i<cand.length;i+=12)parts.push(cand.slice(i,i+12));
    const res=await Promise.all(parts.map(async P=>{
      const r=await fetch("/api/fotos-pruefen",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({la,typ:typ||"",u:P.map(x=>x.u),k:P.map(x=>x.k),z:P.map(x=>x.z?1:0)})}).catch(()=>null);
      if(!r)return null;if(r.status===429){WK_VLIM=Date.now()+36e5;return null}if(!r.ok)return null;
      const j=await r.json().catch(()=>null);return j&&Array.isArray(j.k)&&j.k.length===P.length?j:null}));
    if(res.every(x=>!x))return null;
    const ks=[],qs=[];res.forEach((j,pi)=>parts[pi].forEach((_,i)=>{const k=j&&j.k[i],q=j&&Array.isArray(j.q)?j.q[i]:null;ks.push(k==="pflanze"||k==="blatt"||k==="bluete"||k==="x"?k:null);qs.push(typeof q==="number"&&q>=0&&q<=4?q:null)}));
    ks.q=qs;return ks;''')
rep('''  for(const [k] of WK_KINDS)for(const x of pool[k].slice(WK_CHECK))if(x.z&&out[k].length<WK_POOL)out[k].push(clean(x));''',
    '''  /* ungeprüfte Reserve (sichere Quellen) nur, wenn gar keine KI-Prüfung möglich war: lieber weniger, dafür richtige Fotos */
  if(!ver)for(const [k] of WK_KINDS)for(const x of pool[k].slice(WK_CHECK))if(x.z&&out[k].length<WK_POOL)out[k].push(clean(x));''')
rep('''    if(!ver||x.z)out[x.k].push(clean(x))});''','''    if(!ver)out[x.k].push(clean(x))});''')
open(p,'w',encoding='utf-8').write(s);print('ok')
