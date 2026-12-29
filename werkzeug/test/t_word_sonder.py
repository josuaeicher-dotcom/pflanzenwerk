"""Besondere Dinge in Word-Absätzen bleiben erhalten, wenn man den Absatz auf der Seite ändert: Tabulator, Umbruch, Feld, Textmarke, Steuerelement,
Überarbeiten-Modus, weiche Trennung, Symbol, Kommentar, Link. Aufruf: python3 werkzeug/test/t_word_sonder.py"""
import io,zipfile,base64,re
import pfade, docx
fails=0
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls
from playwright.sync_api import sync_playwright
W=nsdecls('w')
def absatz(inner): return parse_xml(f'<w:p {W} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">{inner}</w:p>')
T=lambda t,rpr="":f'<w:r>{("<w:rPr>"+rpr+"</w:rPr>") if rpr else ""}<w:t xml:space="preserve">{t}</w:t></w:r>'
FALL={
 "tab":T("Name")+'<w:r><w:tab/></w:r>'+T("Josua Eicher schreibt hier"),
 "umbruch":T("Erste Zeile")+'<w:r><w:br/></w:r>'+T("zweite Zeile hier"),
 "seitenumbruch":T("Vor dem Umbruch")+'<w:r><w:br w:type="page"/></w:r>'+T("nach dem Umbruch hier"),
 "feld":T("Seite ")+'<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>'+T("3")+'<w:r><w:fldChar w:fldCharType="end"/></w:r>'+T(" von diesem Dokument hier"),
 "einfachfeld":T("Datum ")+'<w:fldSimple w:instr=" DATE ">'+T("29.12.2026")+'</w:fldSimple>'+T(" steht hier"),
 "textmarke":'<w:bookmarkStart w:id="5" w:name="stelle"/>'+T("Mit Textmarke")+'<w:bookmarkEnd w:id="5"/>'+T(" und Text hier"),
 "steuerelement":T("Vorher ")+'<w:sdt><w:sdtPr><w:id w:val="77"/></w:sdtPr><w:sdtContent>'+T("im Feld")+'</w:sdtContent></w:sdt>'+T(" nachher hier"),
 "ueberarbeiten":T("Alt ")+'<w:ins w:id="9" w:author="LP" w:date="2026-12-01T00:00:00Z">'+T("eingefügt ")+'</w:ins><w:del w:id="10" w:author="LP" w:date="2026-12-01T00:00:00Z"><w:r><w:delText>gelöscht </w:delText></w:r></w:del>'+T("Ende hier"),
 "weich":T("Wort")+'<w:r><w:softHyphen/></w:r>'+T("trennung geht hier")+'<w:r><w:noBreakHyphen/></w:r>'+T("weiter"),
 "symbol":T("Haken ")+'<w:r><w:sym w:font="Wingdings" w:char="F0FC"/></w:r>'+T(" steht hier"),
 "kommentar":'<w:commentRangeStart w:id="0"/>'+T("Kommentierter Text")+'<w:commentRangeEnd w:id="0"/><w:r><w:commentReference w:id="0"/></w:r>'+T(" geht weiter hier"),
}
d=docx.Document(); d.add_heading("1. Probe",1); body=d.element.body; ende=body[-1]
for k,x in FALL.items(): ende.addprevious(absatz(x))
p=d.add_paragraph("Mit Link "); 
rid=d.part.relate_to("https://example.com","http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink",is_external=True)
p._p.append(parse_xml(f'<w:hyperlink {W} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="{rid}">{T("zur Seite")}</w:hyperlink>')); p.add_run(" und Text hier")
b=io.BytesIO(); d.save(b); roh=b.getvalue()
procs,PAGES=pfade.seiten(9361,claude=False)
with sync_playwright() as pw:
    br=pw.chromium.launch(); ctx=br.new_context(service_workers="block"); pg=ctx.new_page()
    ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
    pg.goto(PAGES["Josua"]); pg.wait_for_timeout(700)
    r=pg.evaluate("""async b64=>{const f=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer,L=await pwWordLib(),w=await pwUmwandeln(new File([f],'x.docx'),true),D=h=>new DOMParser().parseFromString('<body>'+h+'</body>','text/html').body;
      const aus=[];const v=D(w.html),n0=v.querySelectorAll('p[data-w]').length;
      for(let i=0;i<n0;i++){const n=D(w.html),e=n.querySelectorAll('p[data-w]')[i];const walk=document.createTreeWalker(e,4);let last=null;while(walk.nextNode())if(walk.currentNode.data.includes('hier'))last=walk.currentNode;if(!last){aus.push([e.textContent,'kein hier']);continue}
        last.data=last.data.replace('hier','hier NEU');let r;try{r=await L.schreiben(f,null,v,n)}catch(x){aus.push([e.textContent,'FEHLER '+x.message]);continue}
        if(!r.buf){aus.push([e.textContent,'keine Datei']);continue}const z=await L.zipLesen(r.buf);let xml='';for(const k of (z.keys?z.keys():Object.keys(z)))if(String(k)==='word/document.xml')xml='da';
        let s='';for(let k=0;k<r.buf.length;k+=32768)s+=String.fromCharCode.apply(null,r.buf.subarray(k,k+32768));aus.push([e.textContent,r.geaendert,btoa(s)])}
      return aus}""",base64.b64encode(roh).decode())
    br.close()
for x in procs:x.terminate()
def absaetze(b): 
    x=zipfile.ZipFile(io.BytesIO(b)).read("word/document.xml").decode(); return re.findall(r'<w:p[ >].*?</w:p>',x,re.S)
A=absaetze(roh); el=lambda x:re.findall(r'<w:(tab|br|fldChar|instrText|fldSimple|bookmarkStart|bookmarkEnd|sdt|ins|del|delText|softHyphen|noBreakHyphen|sym|commentRangeStart|commentRangeEnd|commentReference|hyperlink)[ />]',x)
for row in r:
    if len(row)<3: print("FAIL",row); fails+=1; continue
    B=absaetze(base64.b64decode(row[2])); L=[k for k,(a,b2) in enumerate(zip(A,B)) if a!=b2]; g=len(A)==len(B) and len(L)==1
    vor,nach=(el(A[L[0]]),el(B[L[0]])) if g else ([],[]); g=g and vor==nach and len(vor)>0 and "hier NEU" in re.sub(r'<[^>]+>','',B[L[0]])
    print("ok " if g else "FAIL",repr(row[0][:44]),"bleibt:",", ".join(sorted(set(vor))),"" if g else f"nachher {nach} geändert {L}"); fails+=not g
if len(r)!=len(FALL)+1: print("FAIL",len(r),"Absätze geprüft"); fails+=1
print("ALLE OK" if not fails else f"{fails} FEHLER")
