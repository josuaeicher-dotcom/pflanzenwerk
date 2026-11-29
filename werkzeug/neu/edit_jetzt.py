"""22 Farben zurück und Knopf «Blüht jetzt» (Filter auf den aktuellen Monat). Aufruf: python3 edit_jetzt.py quelle.html"""
import sys
p=sys.argv[1];s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:70],s.count(a));s=s.replace(a,b)
rep('const F=[["Violett",270],["Blau",215],["Petrol",185],["Grün",140],["Oliv",80],["Orange",22],["Rot",355],["Pink",325],["Braun",28,.45]];',
    'const F=[["Violett",270],["Flieder",285],["Pflaume",300],["Indigo",240],["Blau",215],["Schiefer",210,.3],["Petrol",185],["Türkis",170],["Mint",155],["Grün",140],["Waldgrün",120,.7],["Oliv",80],["Senf",45],["Orange",22],["Koralle",10],["Rot",355],["Himbeer",340],["Pink",325],["Braun",28,.45],["Sand",38,.3],["Grau",0,0]];')
rep('    <button class="btn" id="vbtn" aria-expanded="false" aria-controls="vpanel">Angaben</button></span>',
    '    <button class="btn" id="vbtn" aria-expanded="false" aria-controls="vpanel">Angaben</button>\n    <button class="btn" id="nowBtn" aria-pressed="false">Blüht jetzt</button></span>')
rep('function render(){','''const MON_L=["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
/* «Blüht jetzt»: ein Tipp filtert auf die Pflanzen, die in diesem Monat blühen (z. B. für einen Rundgang im Betrieb) */
function syncNow(){const b=$("nowBtn");if(!b)return;const m=String(new Date().getMonth()+1);b.setAttribute("aria-pressed",String(S.mon===m));b.title="Zeigt nur Pflanzen, die im "+MON_L[+m-1]+" blühen"}
function render(){syncNow();''')
rep('  $("fMon").onchange=e=>{S.mon=e.target.value;render()};',
    '  $("fMon").onchange=e=>{S.mon=e.target.value;render()};\n  $("nowBtn").onclick=()=>{const m=String(new Date().getMonth()+1);S.mon=S.mon===m?"":m;$("fMon").value=S.mon;render();toast(S.mon?"Blüht im "+MON_L[+m-1]+": "+sorted().length+" Pflanzen":"Filter «Blüht jetzt» aus")};')
open(p,'w',encoding='utf-8').write(s);print('ok')
