async ([s,seed,n])=>{
 const f=await fetch('/pflanzenwerk/'+s+'/'+s+'.docx').then(r=>r.arrayBuffer()),mit=await pwUmwandeln(new File([f],'x.docx'),true);
 const D=h=>new DOMParser().parseFromString('<body>'+h+'</body>','text/html').body,vor=D(mit.html),nach=D(mit.html);
 let z=seed*7919+s.length*31;const Z=k=>{z=(z*1103515245+12345)&0x7fffffff;return Math.floor((z/0x7fffffff)*k)%k},W=['Substrat','feucht halten','Bewurzelungshormon 0,5 %','wichtig','20 °C','Töpfe','(siehe Bild)','neu dazu'];
 const pic='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AN//Z';
 const log=[],bl=()=>[...nach.querySelectorAll('p,h2,h3,h4,li')].filter(x=>!x.querySelector('p,ul,ol,li')&&x.textContent.trim().length>3),txt=e=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),L=[];while(w.nextNode())if(w.currentNode.nodeValue.trim().length>2)L.push(w.currentNode);return L[Z(L.length)]};
 for(let i=0;i<n;i++){const B=bl(),e=B[Z(B.length)],a=Z(13);const t=txt(e);if(!t)continue;
  if(a===0){const w=t.nodeValue.split(' ');w[Z(w.length)]=W[Z(W.length)];t.nodeValue=w.join(' ');log.push('wort')}
  else if(a===1){const p=Z(t.nodeValue.length);t.nodeValue=t.nodeValue.slice(0,p)+W[Z(W.length)]+t.nodeValue.slice(p);log.push('einf')}
  else if(a===2){e.remove();log.push('weg '+e.tagName)}
  else if(a===3){const p=document.createElement(e.tagName==='LI'?'li':'p');p.textContent='Neuer Absatz: '+W[Z(W.length)];e.after(p);log.push('neu nach '+e.tagName)}
  else if(a===4&&t.nodeValue.length>8){const k=2+Z(t.nodeValue.length-4),r=document.createRange();r.setStart(t,k);r.setEndAfter(e.lastChild);const c=e.cloneNode(false);c.append(r.extractContents());e.after(c);log.push('teilen '+e.tagName)}
  else if(a===5){const q=e.nextElementSibling;if(q&&q.tagName===e.tagName&&!q.querySelector('p,li')){e.append(' ',...q.childNodes);q.remove();log.push('verbinden')}}
  else if(a===6&&t.nodeValue.length>6){const k=Z(t.nodeValue.length-4),r=document.createRange();r.setStart(t,k);r.setEnd(t,k+4);const st=document.createElement(['strong','em','u','sup'][Z(4)]);r.surroundContents(st);log.push('fett')}
  else if(a===7){const h=document.createElement(['h2','h3'][Z(2)]);h.textContent='9. Neues Kapitel '+i;(e.closest('table,ul,ol')||e).before(h);log.push('titel')}
  else if(a===8){const p=document.createElement('p');p.innerHTML='<img src="'+pic+'" width="300" height="200">';(e.closest('table,ul,ol')||e).after(p);log.push('bild')}
  else if(a===9){const T=[...nach.querySelectorAll('table')];if(T.length){const tb=T[Z(T.length)],r=tb.rows[Z(tb.rows.length)];if(Z(3)){const n2=document.createElement('tr');[...r.cells].forEach((c,i)=>{const td=document.createElement('td');td.textContent='Zelle '+i;n2.append(td)});r.after(n2);log.push('zeile')}else if(tb.rows.length>2){r.remove();log.push('zeile weg')}}}
  else if(a===10){const ul=document.createElement(Z(2)?'ul':'ol');ul.innerHTML='<li>Punkt eins</li><li>Punkt <strong>zwei</strong></li>';(e.closest('table,ul,ol')||e).after(ul);log.push('liste')}
  else if(a===11){e.classList.add(Z(2)?'pw-a-c':'pw-a-r');log.push('mitte')}
  else if(a===12){const k=[...nach.children];const x=k[Z(k.length)],y=k[Z(k.length)];if(x!==y&&!x.contains(y)&&!y.contains(x)){y.after(x);log.push('schieben')}}
 }
 let r;try{r=await PKWord.schreiben(f,null,vor,nach)}catch(e){return {log,fehler:String(e&&e.stack||e).slice(0,700)}}
 if(!r.buf)return {log,n:0};
 const wieder=await pwUmwandeln(new File([r.buf],'x.docx'),true),W2=D(wieder.html);
 const norm=body=>{const L=[];const geh=(e,wo)=>{for(const c of e.children){const T=c.tagName;if(/^(UL|OL|DIV|FIGURE|SECTION|TBODY|THEAD|TABLE)$/.test(T)){if(T==='TABLE')L.push('<tab '+c.rows.length+'>');geh(c,T==='UL'||T==='OL'?T:wo)}else if(T==='TR'){L.push('<tr>');geh(c,wo)}else if(T==='TD'||T==='TH'){L.push('<td>');if([...c.children].some(x=>/^(P|UL|OL|TABLE|H\d)$/.test(x.tagName)))geh(c,'');else if(c.textContent.trim()||c.querySelector('img'))L.push('P||'+txt2(c))}
     else if(T==='LI'){const eig=[...c.childNodes].filter(x=>!(x.nodeType===1&&/^[UO]L$/.test(x.tagName))),d=document.createElement('div');d.append(...eig.map(x=>x.cloneNode(true)));if(d.textContent.trim()||d.querySelector('img'))L.push(wo+' LI|'+txt2(d));for(const u of c.children)if(/^[UO]L$/.test(u.tagName))geh(u,u.tagName)}
     else if(/^(P|H\d)$/.test(T)){if(c.textContent.trim()||c.querySelector('img'))L.push(T+'|'+(c.classList.contains('pw-a-c')?'c':c.classList.contains('pw-a-r')?'r':'')+'|'+txt2(c))}}};
   const txt2=e=>{let o='';const g=(n,f)=>{for(const c of n.childNodes){if(c.nodeType===3){for(const ch of c.nodeValue.replace(/\u00a0/g,' '))o+=f&&ch.trim()?ch+f:ch}else if(c.nodeType===1){if(c.tagName==='BR')o+='⏎';else if(c.tagName==='IMG')o+='[B]';else{const m={STRONG:'*',B:'*',EM:'/',I:'/',U:'_',SUP:'^',SUB:'~'}[c.tagName]||'';g(c,f.includes(m)?f:[...f+m].sort().join(''))}}}};g(e,'');return o.replace(/⏎+$/,'').replace(/\s+/g,' ').trim()};
   geh(body,'');return L};
 const a=norm(nach),b=norm(W2);let i=0;while(i<a.length&&a[i]===b[i])i++;
  return {log,n:r.geaendert,gleich:a.length===b.length&&i===a.length,wo:i<Math.max(a.length,b.length)?[a.slice(Math.max(0,i-1),i+3),b.slice(Math.max(0,i-1),i+3)]:null}
}
