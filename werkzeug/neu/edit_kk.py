"""Karteikarten neu (Auswahl, Fotos mit KI-Wahl, Druck-Layout repariert) und «Rückgängig» für Internet-Fotos.
Aufruf: python3 edit_kk.py quelle.html"""
import sys
p=sys.argv[1];s=open(p,encoding='utf-8').read();W='/home/claude/work/'
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:90],s.count(a));s=s.replace(a,b)
# 1) Karteikarten-Block ersetzen
i=s.index('/* ---- Karteikarten zum Drucken (oder als PDF speichern) ---- */');j=s.index('/* ---- Fotos für unterwegs:')
s=s[:i]+open(W+'kk/kk.js',encoding='utf-8').read()+s[j:]
# 2) Rückgängig für Internet-Fotos
rep('function wkoSave(){store.set("pk:wkov",JSON.stringify(WKO))}','''function wkoSave(){store.set("pk:wkov",JSON.stringify(WKO))}
/* Internet-Fotos verschieben, löschen, ein-/ausschalten: alten Stand merken, damit «Rückgängig» geht */
function wkoUndo(id,before,label){const p=plantOf(id);UNDO.push({id,k:"wk",w:before,l:(p?p.la:"Pflanze")+": "+label,t:Date.now()});if(UNDO.length>30)UNDO=UNDO.slice(-30);undoSave();syncUndo()}
function wkoChange(id,label,fn){const before=WKO[id]?JSON.parse(JSON.stringify(WKO[id])):null;fn();wkoSave();wkoUndo(id,before,label)}''')
rep('t.onchange=()=>{const ov=wkOvOf(p.id);if(t.checked)delete ov.off;else ov.off=true;wkoSave();toast(t.checked?"Internet-Fotos wieder eingeschaltet":"Bei dieser Pflanze kommen keine Internet-Fotos mehr");',
    't.onchange=()=>{wkoChange(p.id,t.checked?"Internet-Fotos eingeschaltet":"Internet-Fotos ausgeschaltet",()=>{const ov=wkOvOf(p.id);if(t.checked)delete ov.off;else ov.off=true});toast(t.checked?"Internet-Fotos wieder eingeschaltet":"Bei dieser Pflanze kommen keine Internet-Fotos mehr",1);')
rep('el.onchange=()=>{wkOvOf(p.id).m[el.dataset.wkmv]=el.value;wkoSave();toast("Foto verschoben nach «"+WK_KINDS.find(z=>z[0]===el.value)[1]+"»");',
    'el.onchange=()=>{wkoChange(p.id,"Foto verschoben",()=>{wkOvOf(p.id).m[el.dataset.wkmv]=el.value});toast("Foto verschoben nach «"+WK_KINDS.find(z=>z[0]===el.value)[1]+"»",1);')
rep('el.onclick=()=>{wkOvOf(p.id).h.push(el.dataset.wkrm);wkoSave();toast("Foto gelöscht");',
    'el.onclick=()=>{wkoChange(p.id,"Foto gelöscht",()=>{wkOvOf(p.id).h.push(el.dataset.wkrm)});toast("Foto gelöscht",1);')
rep('back.onclick=()=>{wkOvOf(p.id).h=[];wkoSave();toast("Gelöschte Fotos sind wieder da");',
    'back.onclick=()=>{wkoChange(p.id,"gelöschte Fotos zurückgeholt",()=>{wkOvOf(p.id).h=[]});toast("Gelöschte Fotos sind wieder da",1);')
rep('''{const x=d._list[d._i],p=d._p,ov=WKO[p.id]||(WKO[p.id]={h:[],m:{}});ov.h=ov.h||[];ov.m=ov.m||{};
      if(t.dataset.wb==="rm"){ov.h.push(x.u);toast("Foto entfernt")}else{ov.m[x.u]=t.dataset.k;toast("Foto verschoben nach «"+WK_KINDS.find(z=>z[0]===t.dataset.k)[1]+"»")}
      wkoSave();d.close();wkRepaint(p)}''','''{const x=d._list[d._i],p=d._p,rm=t.dataset.wb==="rm",k=t.dataset.k;
      wkoChange(p.id,rm?"Foto entfernt":"Foto verschoben",()=>{const ov=WKO[p.id]||(WKO[p.id]={h:[],m:{}});ov.h=ov.h||[];ov.m=ov.m||{};if(rm)ov.h.push(x.u);else ov.m[x.u]=k});
      toast(rm?"Foto entfernt":"Foto verschoben nach «"+WK_KINDS.find(z=>z[0]===k)[1]+"»",1);d.close();wkRepaint(p)}''')
rep('if(back)back.onclick=()=>{if(WKO[p.id]){WKO[p.id].h=[];wkoSave()}toast("Entfernte Fotos sind wieder da");',
    'if(back)back.onclick=()=>{if(WKO[p.id])wkoChange(p.id,"entfernte Fotos zurückgeholt",()=>{WKO[p.id].h=[]});toast("Entfernte Fotos sind wieder da",1);')
rep('''async function undoLast(){
  if(!db||!canEdit||!UNDO.length)return;
  const u=UNDO.pop();undoSave();''','''async function undoLast(){
  if(!UNDO.length)return;
  if(UNDO[UNDO.length-1].k==="wk"){const u=UNDO.pop();undoSave();if(u.w)WKO[u.id]=u.w;else delete WKO[u.id];wkoSave();
    const p=plantOf(u.id);if(p){wkRepaint(p);if(cur===u.id)wkForm(p)}toast("Rückgängig gemacht: "+u.l);syncUndo();return}
  if(!db||!canEdit)return;
  const u=UNDO.pop();undoSave();''')
# 3) CSS für die Auswahl
rep('.kkf{border:1px solid var(--line);','''.kkpick{border:1px solid var(--line);border-radius:10px;margin:8px 0;padding:8px 12px;background:var(--surface)}
.kkpick summary{cursor:pointer;min-height:32px;display:flex;align-items:center}
.kkrow{display:flex;gap:8px;align-items:center;margin:6px 0}.kkrow .search{flex:1;margin:0}
.kkl{max-height:38vh;overflow:auto;border-top:1px solid var(--line);padding-top:4px}
.kkl label{display:flex;gap:8px;align-items:center;padding:5px 2px;min-height:34px}.kkl input{width:18px;height:18px;flex:none;accent-color:var(--accent)}
.kkf{border:1px solid var(--line);''')
open(p,'w',encoding='utf-8').write(s);print('edit_kk ok')
