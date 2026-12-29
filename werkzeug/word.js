/* Word-Datei (.docx) ändern, ohne ihr Aussehen anzutasten. Wird erst geladen, wenn jemand eine mit Word verbundene Lerndoku bearbeitet (/pflanzenwerk/word.js).
   So geht es: Vor dem Umwandeln (mammoth) bekommt jeder Absatz und jedes Bild eine unsichtbare Nummer (markiert). Aus den Nummern werden im HTML
   data-w (Absatz), data-wb (Bild), data-wz/-wr/-wt (Zelle, Zeile, Tabelle). Beim Speichern vergleicht schreiben() den Text vor und nach dem Bearbeiten
   und ändert in der Word-Datei nur die Absätze, die wirklich anders sind. Alles andere (Deckblatt, Verzeichnis, Vorlagen, Kopfzeilen) bleibt, wie es ist.
   Wurde das Word inzwischen auch geändert, kommen beide Änderungen zusammen (Wort für Wort, siehe mischen). Test: werkzeug/test/t_word.py */
(function(){
"use strict";
const W="http://schemas.openxmlformats.org/wordprocessingml/2006/main",R="http://schemas.openxmlformats.org/officeDocument/2006/relationships",
  W14="http://schemas.microsoft.com/office/word/2010/wordml",PR="http://schemas.openxmlformats.org/package/2006/relationships",
  WP="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing",A="http://schemas.openxmlformats.org/drawingml/2006/main",PIC="http://schemas.openxmlformats.org/drawingml/2006/picture";
/* ---- ZIP lesen und schreiben (ohne Zusatzprogramm); unveränderte Teile bleiben gepackt, wie sie sind ---- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=u=>{let c=~0;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return ~c>>>0};
const durch=async(u,s)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
function zipLesen(buf){
  const u=buf instanceof Uint8Array?buf:new Uint8Array(buf),d=new DataView(u.buffer,u.byteOffset,u.byteLength),nein=()=>{throw new Error("Das ist keine Word-Datei (.docx).")};
  let e=u.length-22;while(e>=0&&e>u.length-65600&&d.getUint32(e,true)!==0x06054b50)e--;
  if(e<0||e<=u.length-65600)nein();
  const L=[];let p=d.getUint32(e+16,true);
  for(let i=d.getUint16(e+10,true);i>0;i--){
    if(p+46>u.length||d.getUint32(p,true)!==0x02014b50)nein();
    const cs=d.getUint32(p+20,true),nl=d.getUint16(p+28,true),lo=d.getUint32(p+42,true),nb=u.slice(p+46,p+46+nl),st=lo+30+d.getUint16(lo+26,true)+d.getUint16(lo+28,true);
    const z={name:new TextDecoder().decode(nb),nb,m:d.getUint16(p+10,true),zeit:d.getUint32(p+12,true),crc:d.getUint32(p+16,true),us:d.getUint32(p+24,true),roh:u.subarray(st,st+cs)};
    if(z.m!==0&&z.m!==8)nein();
    if(!z.name.endsWith("/"))L.push(z);
    p+=46+nl+d.getUint16(p+30,true)+d.getUint16(p+32,true);
  }
  return L;
}
async function lies(L,name){const z=L.find(x=>x.name===name);if(!z)return null;return z.m===0?z.roh:durch(z.roh,new DecompressionStream("deflate-raw"))}
const liesText=async(L,name)=>{const u=await lies(L,name);return u?new TextDecoder().decode(u):null};
async function setz(L,name,inhalt,packen=true){
  const u=typeof inhalt==="string"?new TextEncoder().encode(inhalt):inhalt,alt=L.find(x=>x.name===name);
  const g=packen&&typeof CompressionStream!=="undefined"?await durch(u,new CompressionStream("deflate-raw")):null,gut=g&&g.length<u.length;
  const z={name,nb:new TextEncoder().encode(name),m:gut?8:0,zeit:alt?alt.zeit:0x5c210000,crc:crc32(u),us:u.length,roh:gut?g:u};
  if(alt)L[L.indexOf(alt)]=z;else L.push(z);
}
function zipSchreiben(L){
  const T=[],K=[];let off=0;
  for(const z of L){
    const utf=z.nb.some(x=>x>127)?0x800:0,h=new DataView(new ArrayBuffer(30)),c=new DataView(new ArrayBuffer(46));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,utf,true);h.setUint16(8,z.m,true);h.setUint32(10,z.zeit,true);h.setUint32(14,z.crc,true);h.setUint32(18,z.roh.length,true);h.setUint32(22,z.us,true);h.setUint16(26,z.nb.length,true);
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,utf,true);c.setUint16(10,z.m,true);c.setUint32(12,z.zeit,true);c.setUint32(16,z.crc,true);c.setUint32(20,z.roh.length,true);c.setUint32(24,z.us,true);c.setUint16(28,z.nb.length,true);c.setUint32(42,off,true);
    T.push(new Uint8Array(h.buffer),z.nb,z.roh);K.push(new Uint8Array(c.buffer),z.nb);off+=30+z.nb.length+z.roh.length;
  }
  const kl=K.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,L.length,true);e.setUint16(10,L.length,true);e.setUint32(12,kl,true);e.setUint32(16,off,true);
  const alle=[...T,...K,new Uint8Array(e.buffer)],aus=new Uint8Array(alle.reduce((a,x)=>a+x.length,0));let p=0;for(const x of alle){aus.set(x,p);p+=x.length}
  return aus;
}
/* ---- XML ---- */
function xml(t,was){const d=new DOMParser().parseFromString(t,"application/xml");if(d.getElementsByTagName("parsererror").length)throw new Error("Die Word-Datei ist beschädigt ("+was+").");return d}
const text=d=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'+new XMLSerializer().serializeToString(d.documentElement);
const ist=(n,name)=>!!n&&n.nodeType===1&&n.namespaceURI===W&&n.localName===name;
const kind=(n,name)=>{for(let c=n&&n.firstElementChild;c;c=c.nextElementSibling)if(ist(c,name))return c;return null};
const kinder=(n,name)=>[...(n?n.children:[])].filter(c=>ist(c,name));
const el=(d,name,at)=>{const e=d.createElementNS(W,"w:"+name);for(const k in at||{})e.setAttributeNS(W,"w:"+k,String(at[k]));return e};
const wert=(n,k="val")=>n?n.getAttributeNS(W,k):null;
const absaetze=d=>[...d.getElementsByTagNameNS(W,"p")];
const bilder=d=>[...d.getElementsByTagNameNS(W,"drawing"),...d.getElementsByTagNameNS(W,"pict")].filter(b=>!(b.parentElement&&b.parentElement.closest&&hatVorfahr(b,["drawing","pict"])));
function hatVorfahr(n,namen){for(let p=n.parentElement;p;p=p.parentElement)if(p.namespaceURI===W&&namen.includes(p.localName))return true;return false}
const inFeld=p=>hatVorfahr(p,["txbxContent"]);
/* Reihenfolge der Angaben in rPr und pPr, wie Word sie verlangt */
const RF="rStyle rFonts b bCs i iCs caps smallCaps strike dstrike outline shadow emboss imprint noProof snapToGrid vanish webHidden color spacing w kern position sz szCs highlight u effect bdr shd fitText vertAlign rtl cs em lang eastAsianLayout specVanish oMath".split(" ");
const PF="pStyle keepNext keepLines pageBreakBefore framePr widowControl numPr suppressLineNumbers pBdr shd tabs suppressAutoHyphens kinsoku wordWrap overflowPunct topLinePunct autoSpaceDE autoSpaceDN bidi adjustRightInd snapToGrid spacing ind contextualSpacing mirrorIndents suppressOverlap jc textDirection textAlignment textboxTightWrap outlineLvl divId cnfStyle rPr sectPr pPrChange".split(" ");
function angabe(pr,folge,name,at){   /* setzen (at) oder wegnehmen (at=null) */
  let a=kind(pr,name);if(at===null){if(a)a.remove();return}
  if(a){while(a.attributes.length)a.removeAttributeNode(a.attributes[0]);for(const k in at)a.setAttributeNS(W,"w:"+k,String(at[k]));return}
  a=el(pr.ownerDocument,name,at);const i=folge.indexOf(name);let v=null;for(const c of pr.children)if(c.namespaceURI===W&&folge.indexOf(c.localName)>i){v=c;break}
  pr.insertBefore(a,v);
}
/* ---- 1. Nummern setzen: als Text aus dem privaten Zeichenbereich, den überstehen mammoth und das Bereinigen ---- */
const PA="\ue000",BI="\ue002",EN="\ue001",MARKE=/[\ue000\ue002](\d+)\ue001/g;
async function lesen(buf){
  const L=zipLesen(buf),t=await liesText(L,"word/document.xml");if(!t)throw new Error("Das ist keine Word-Datei (.docx).");
  return {L,dok:xml(t,"Text")};
}
async function markiert(buf){
  const {L,dok}=await lesen(buf);
  bilder(dok).forEach((b,i)=>{const t=el(dok,"t");t.textContent=BI+i+EN;b.parentNode.insertBefore(t,b)});
  absaetze(dok).forEach((p,i)=>{const r=el(dok,"r"),t=el(dok,"t"),pr=kind(p,"pPr");t.textContent=PA+i+EN;r.appendChild(t);p.insertBefore(r,pr?pr.nextSibling:p.firstChild)});
  farben(dok);
  await setz(L,"word/document.xml",text(dok),false);
  /* dazu, was mammoth weglässt: Ausrichtung je Absatz (Mitte, rechts), auch aus der Vorlage */
  const jc=ausrichtungen(dok,await liesText(L,"word/styles.xml"));
  return {buf:zipSchreiben(L).buffer,jc};
}
/* Schriftfarben sieht mammoth nicht: für die Anzeige als Zeichenvorlage pkrot, pkblau … eintragen (nur in der Kopie zum Umwandeln) */
function farbe(hex){
  const m=/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex||"");if(!m)return "";for(const k in FARBE)if(FARBE[k]===hex.toUpperCase())return k==="grau"?"":k;
  const [r,g,b]=m.slice(1).map(x=>parseInt(x,16)/255),hi=Math.max(r,g,b),lo=Math.min(r,g,b),l=(hi+lo)/2,d=hi-lo,s=d?d/(1-Math.abs(2*l-1)):0;if(s<.35||l>.8||l<.16)return "";
  let h=hi===r?((g-b)/d+6)%6:hi===g?(b-r)/d+2:(r-g)/d+4;h*=60;return h<14||h>=340?"rot":h<65?"orange":h<170?"gruen":h<255?"blau":"violett";
}
function farben(dok){
  for(const r of dok.getElementsByTagNameNS(W,"r")){const pr=kind(r,"rPr"),f=farbe(wert(kind(pr,"color")));if(!f||hatVorfahr(r,["hyperlink"]))continue;
    let p=r.parentElement;while(p&&!ist(p,"p"))p=p.parentElement;if(/heading|berschrift|tit(le|el)/i.test(wert(kind(kind(p,"pPr"),"pStyle"))||""))continue;angabe(pr,RF,"rStyle",{val:"pk"+f})}
}
function ausrichtungen(dok,stile){
  const S={};if(stile)try{for(const s of xml(stile,"Vorlagen").getElementsByTagNameNS(W,"style")){const pr=kind(s,"pPr");S[wert(s,"styleId")]={jc:wert(kind(pr,"jc")),basis:wert(kind(s,"basedOn"))}}}catch(e){}
  const aus=id=>{for(let n=0;id&&S[id]&&n<12;n++){if(S[id].jc)return S[id].jc;id=S[id].basis}return null};
  return absaetze(dok).map(p=>{const pr=kind(p,"pPr"),j=wert(kind(pr,"jc"))||aus(wert(kind(pr,"pStyle")));return j==="center"?"c":j==="right"||j==="end"?"r":""});
}
/* 2. Aus den Nummern werden Merkmale am HTML (nach dem Bereinigen aufrufen) */
const BLOCK="p,h1,h2,h3,h4,h5,h6,li,figcaption,td,th";
function marken(body,jc,buf){
  const w=document.createTreeWalker(body,NodeFilter.SHOW_TEXT),T=[];while(w.nextNode())if(/[\ue000\ue002]/.test(w.currentNode.nodeValue))T.push(w.currentNode);
  for(const t of T){
    for(const m of t.nodeValue.matchAll(MARKE)){
      if(m[0][0]===PA){const b=t.parentElement.closest(BLOCK);if(!b)continue;
        if(!b.hasAttribute("data-w")&&!/^T[DH]$/.test(b.tagName)){b.setAttribute("data-w",m[1]);const a=jc&&jc[+m[1]];if(a)b.classList.add("pw-a-"+a)}
        const z=b.closest("td,th");if(z&&!z.hasAttribute("data-wz"))z.setAttribute("data-wz",m[1]);
      }else{const alle=[...body.querySelectorAll("img")],i=alle.find(x=>t.compareDocumentPosition(x)&4);if(i&&!i.hasAttribute("data-wb"))i.setAttribute("data-wb",m[1])}
    }
    t.nodeValue=t.nodeValue.replace(MARKE,"");
  }
  return body;
}
/* ---- 3. HTML in Absätze und Zeichen zerlegen ---- */
const leerraum=c=>c===" "||c==="\u00a0"||c==="\n"&&false;
function zeichen(knoten){
  const Z=[],geh=(n,f)=>{
    if(n.nodeType===3){for(const c of n.nodeValue)Z.push({c:c==="\u00a0"||c==="\n"||c==="\r"?" ":c,f});return}
    if(n.nodeType!==1)return;const t=n.tagName;
    if(t==="BR"){Z.push({c:"\n",f});return}
    if(t==="IMG"){Z.push({c:"\ufffc",f,bild:{wb:n.getAttribute("data-wb"),src:n.getAttribute("src")||"",w:+n.getAttribute("width")||0,h:+n.getAttribute("height")||0,alt:n.getAttribute("alt")||""}});return}
    const g={...f};
    if(t==="STRONG"||t==="B")g.b=1;else if(t==="EM"||t==="I")g.i=1;else if(t==="U")g.u=1;else if(t==="S"||t==="STRIKE"||t==="DEL")g.s=1;else if(t==="SUP")g.v="superscript";else if(t==="SUB")g.v="subscript";
    else if(t==="A"&&n.getAttribute("href"))g.a=n.getAttribute("href");
    for(const k of n.classList){let m;if((m=/^pw-f-(\w+)$/.exec(k)))g.f=m[1];else if((m=/^pw-(g-\w+|pt-\d+)$/.exec(k)))g.g=m[1];else if(k==="pw-m")g.m=1}
    for(const c of n.childNodes)geh(c,g);
  };
  for(const n of knoten)geh(n,{});
  if(Z.length&&Z[Z.length-1].c==="\n")Z.pop();   /* letztes <br> ist nur ein Platzhalter */
  while(Z.length&&Z[Z.length-1].c===" ")Z.pop();while(Z.length&&Z[0].c===" ")Z.shift();
  return Z;
}
const art=e=>/^H([1-6])$/.test(e.tagName)?"h"+e.tagName[1]:e.tagName==="FIGCAPTION"||e.classList.contains("pw-cap")?"cap":"p";
const ausr=e=>e.classList.contains("pw-a-c")?"c":e.classList.contains("pw-a-r")?"r":"";
function bloecke(root,li,aus=[],jc=""){
  let lose=[];
  const weg=()=>{if(lose.some(n=>n.nodeType===3?n.nodeValue.trim():n.nodeType===1&&n.tagName!=="BR"))aus.push({t:"p",art:li?"li":"p",li,jc,Z:zeichen(lose)});lose=[]};
  const para=(n,k)=>{const w=n.getAttribute("data-w");aus.push({t:"p",art:k||art(n),li,jc:ausr(n)||jc,w:w===null?null:+w,Z:zeichen(n.childNodes)})};
  for(const n of [...root.childNodes]){
    if(n.nodeType===3){lose.push(n);continue}if(n.nodeType!==1)continue;const T=n.tagName;
    if(T==="P"||/^H[1-6]$/.test(T)||T==="FIGCAPTION"){weg();para(n,li?"li":null)}
    else if(T==="UL"||T==="OL"){weg();for(const x of [...n.children]){const L={art:T,stufe:li?li.stufe+1:0};
      if(x.tagName!=="LI"){if(/^[UO]L$/.test(x.tagName)){const h=document.createElement("div");h.append(x.cloneNode(true));bloecke(h,L,aus,jc)}continue}
      const innen=[...x.childNodes].filter(c=>!(c.nodeType===1&&/^[UO]L$/.test(c.tagName))),blk=innen.some(c=>c.nodeType===1&&/^(P|H[1-6]|TABLE|DIV|FIGURE)$/.test(c.tagName));
      if(blk)bloecke({childNodes:innen},L,aus,ausr(x)||jc);
      else{const w=x.getAttribute("data-w");aus.push({t:"p",art:"li",li:L,jc:ausr(x)||jc,w:w===null?null:+w,Z:zeichen(innen)})}
      for(const u of x.children)if(/^[UO]L$/.test(u.tagName)){const h=document.createElement("div");h.append(u.cloneNode(true));bloecke(h,L,aus,jc)}}}
    else if(T==="TABLE"){weg();aus.push({t:"tab",el:n})}
    else if(T==="HR"){weg();aus.push({t:"hr"})}
    else if(T==="DIV"||T==="FIGURE"||T==="SECTION"||T==="BLOCKQUOTE"||T==="THEAD"||T==="TBODY"){weg();bloecke(n,li,aus,ausr(n)||jc)}
    else lose.push(n);
  }
  weg();return aus;
}
/* ---- 4. Word-Absatz in Zeichen zerlegen: sichtbare Zeichen und unsichtbare Teile (Textmarken, Felder) an ihrer Stelle ---- */
function teile(p,bildNr){
  const T=[],lauf=(r,h)=>{const pr=kind(r,"rPr");
    for(const c of r.childNodes){if(c===pr||c.nodeType!==1)continue;const n=c.namespaceURI===W?c.localName:"";
      const neu=(z,x)=>T.push({c:z,pr,h,...x});
      if(n==="t")for(const z of c.textContent)neu(z==="\u00a0"?" ":z,z==="\u00a0"?{nb:1}:{});
      else if(n==="tab"||n==="ptab")neu("\t",n==="ptab"?{k:c}:{});
      else if(n==="br"&&!["page","column"].includes(wert(c,"type"))||n==="cr")neu("\n",{k:c});
      else if(n==="noBreakHyphen")neu("\u2011",{k:c});
      else if(n==="softHyphen")neu("\u00ad",{k:c});
      else if(n==="drawing"||n==="pict")neu("\ufffc",{k:c,wb:bildNr.has(c)?bildNr.get(c):null});
      else if(n==="lastRenderedPageBreak")continue;
      else neu("",{k:c});   /* Felder, Fussnoten, Formen: bleiben unverändert an ihrer Stelle */
    }};
  const geh=(n,h)=>{for(const c of n.childNodes){if(c.nodeType!==1)continue;const t=c.namespaceURI===W?c.localName:"";
    if(t==="pPr"||t==="proofErr")continue;
    if(t==="r")lauf(c,h);
    else if((t==="hyperlink"||t==="ins"||t==="smartTag"||t==="fldSimple")&&c.getElementsByTagNameNS(W,"r").length)geh(c,[...h,c]);
    else T.push({c:"",ganz:c,h})}};
  geh(p,[]);return T;
}
/* ---- 5. Vergleichen: Wort für Wort (längste gemeinsame Folge) ---- */
function woerter(Z,s){const L=[];let i=0;while(i<Z.length){const c=Z[i].c;let j=i+1;if(c===""){i++;continue}
  if(/[\p{L}\p{N}]/u.test(c))while(j<Z.length&&Z[j].c!==""&&/[\p{L}\p{N}]/u.test(Z[j].c))j++;
  L.push({s:c==="\ufffc"?"\ufffc"+s(Z[i]):Z.slice(i,j).map(x=>x.c).join(""),a:i,b:j});i=j}return L}
/* Paare gleicher Zeichen: Map von Stelle in X auf Stelle in Y */
function gleich(X,Y,sx,sy){
  const a=woerter(X,sx),b=woerter(Y,sy),M=new Map(),paar=(x,y)=>{for(let k=0;k<x.b-x.a;k++)M.set(x.a+k,y.a+k)};
  let v=0,ea=a.length,eb=b.length;while(v<ea&&v<eb&&a[v].s===b[v].s){paar(a[v],b[v]);v++}
  while(ea>v&&eb>v&&a[ea-1].s===b[eb-1].s){ea--;eb--;paar(a[ea],b[eb])}
  const n=ea-v,m=eb-v;if(!n||!m||n*m>9e6)return M;
  const D=Array.from({length:n+1},()=>new Uint16Array(m+1));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)D[i][j]=a[v+i].s===b[v+j].s?D[i+1][j+1]+1:Math.max(D[i+1][j],D[i][j+1]);
  for(let i=0,j=0;i<n&&j<m;){if(a[v+i].s===b[v+j].s&&D[i][j]===D[i+1][j+1]+1){paar(a[v+i],b[v+j]);i++;j++}else if(D[i+1][j]>=D[i][j+1])i++;else j++}
  return M;
}
/* ---- 6. Schriftangaben ---- */
const FARBE={rot:"C62828",orange:"E06C00",gruen:"2E7D32",blau:"1565C0",violett:"7B3FB5",grau:"757575"},GROESSE={"g-s":18,"g-l":28,"g-xl":34};
function schrift(dok,pr,alt,neu){   /* pr: bisherige Angaben (oder null), alt/neu: was das HTML vorher und nachher sagt */
  const p=pr?pr.cloneNode(true):el(dok,"rPr"),an=k=>!!alt[k]!==!!neu[k];
  const anaus=(k,namen)=>{if(an(k))for(const n of namen)angabe(p,RF,n,neu[k]?{}:null)};
  anaus("b",["b","bCs"]);anaus("i",["i","iCs"]);anaus("s",["strike"]);
  if(an("u"))angabe(p,RF,"u",neu.u?{val:"single"}:null);
  if(an("m"))angabe(p,RF,"highlight",neu.m?{val:"yellow"}:null);
  if((alt.v||"")!==(neu.v||""))angabe(p,RF,"vertAlign",neu.v?{val:neu.v}:null);
  if((alt.f||"")!==(neu.f||""))angabe(p,RF,"color",FARBE[neu.f]?{val:FARBE[neu.f]}:null);
  if((alt.g||"")!==(neu.g||"")){const n=neu.g?GROESSE[neu.g]||(/^pt-(\d+)$/.exec(neu.g)||[])[1]*2:0;for(const k of ["sz","szCs"])angabe(p,RF,k,n?{val:n}:null)}
  return p.children.length?p:null;
}
const gleichF=(a,b)=>["b","i","u","s","v","f","g","m","a"].every(k=>String(a[k]||"")===String(b[k]||""));
const kurz=f=>["b","i","u","s","v","f","g","m","a"].map(k=>f[k]||"").join("|");
const bildId=x=>x.bild?(x.bild.wb!==null&&x.bild.wb!==""&&x.bild.wb!==undefined?"w"+x.bild.wb:"n"+x.bild.src.length+x.bild.src.slice(-40)):x.wb!==null&&x.wb!==undefined?"w"+x.wb:"?";
const bildGr=x=>x.bild?x.bild.w+"x"+x.bild.h:"";
/* Unterschrift eines Absatzes: gleich heisst, es gibt nichts zu ändern */
const sig=b=>b.art+(b.li?b.li.art+b.li.stufe:"")+b.jc+"\u0001"+b.Z.map(z=>z.c+(z.bild?bildId(z)+bildGr(z):"")+"\u0002"+kurz(z.f)).join("");
/* ---- 7. Den Absatz neu zusammensetzen ---- */
async function fuellen(K,p,T,B,N,vorlage){
  /* T: Zeichen im Word jetzt, B: HTML vor dem Bearbeiten, N: HTML nachher. Beide Änderungen zusammen: gelöscht ist, was eine Seite gelöscht hat. */
  const {dok}=K,BT=gleich(B,T,bildId,bildId),BN=gleich(B,N,bildId,bildId),TB=new Map([...BT].map(([a,b])=>[b,a])),NB=new Map([...BN].map(([a,b])=>[b,a]));
  const aus=[];let t=0,n=0;
  const nachbar=()=>{for(let i=aus.length-1;i>=0;i--)if(aus[i].c&&aus[i].c!=="\ufffc")return aus[i];return null};
  const tBis=e=>{for(;t<e;t++){const x=T[t];if(TB.has(t))continue;/* im HTML gelöscht: gehört zu einem B, das in N fehlt */aus.push({...x,f:{},hf:{}})}};
  const nBis=e=>{for(;n<e;n++){if(NB.has(n))continue;aus.push({c:N[n].c,bild:N[n].bild,f:N[n].f,neu:1})}};
  for(let b=0;b<B.length;b++){
    const it=BT.get(b),inn=BN.get(b);
    if(it!==undefined)tBis(it);
    if(inn!==undefined)nBis(inn);
    if(it!==undefined&&inn!==undefined)aus.push({...T[it],f:N[inn].f,hf:B[b].f,bild:N[inn].bild,bildAlt:B[b].bild});
    if(it!==undefined)t=it+1;if(inn!==undefined)n=inn+1;
  }
  tBis(T.length);nBis(N.length);
  /* neue Zeichen bekommen die Schrift der Nachbarn */
  const ref=i=>{for(let k=i-1;k>=0;k--)if(aus[k].c&&!aus[k].neu&&aus[k].c!=="\ufffc")return aus[k];for(let k=i+1;k<aus.length;k++)if(aus[k].c&&!aus[k].neu&&aus[k].c!=="\ufffc")return aus[k];return null};
  const leereSchrift=vorlage||K.schriftVon(T)||null;
  aus.forEach((x,i)=>{if(!x.neu)return;const r=ref(i);x.pr=r?r.pr:leereSchrift;x.hf=r?r.hf||{}:{};x.h=r&&r.h&&r.h.length&&!x.f.a&&(r.hf||{}).a?[]:r?r.h.filter(h=>!ist(h,"hyperlink")||x.f.a&&x.f.a===(r.hf||{}).a):[];if(r&&r.h&&r.h.some(h=>ist(h,"hyperlink"))&&!x.f.a)x.pr=leereSchrift});
  /* aufräumen und neu schreiben */
  const pPr=kind(p,"pPr");[...p.childNodes].forEach(c=>{if(c!==pPr)c.remove()});
  let huellen=[],ziel=p,run=null,schl="",tx=null;
  const zu=()=>{run=null;tx=null;schl=""};
  for(const x of aus){
    let h=x.h||[];const link=x.f&&x.f.a&&(x.neu||x.f.a!==(x.hf||{}).a)?x.f.a:"";
    if(link&&!h.some(q=>ist(q,"hyperlink")))h=[...h,{link}];
    else if(!x.neu&&(x.hf||{}).a&&x.f&&!x.f.a)h=h.filter(q=>!ist(q,"hyperlink"));
    const hk=h.map(q=>q.link?"l:"+q.link:q),anders=hk.length!==huellen.length||hk.some((q,i)=>q!==huellen[i]);
    if(anders){zu();ziel=p;for(const q of h){let e;if(q.link){e=el(dok,"hyperlink",{history:1});e.setAttributeNS(R,"r:id",K.linkNr(q.link))}else{e=q.cloneNode(false)}ziel.appendChild(e);ziel=e}huellen=hk}
    if(x.ganz){zu();ziel.appendChild(x.ganz);continue}
    let pr=x.f?schrift(dok,x.pr,x.hf||{},x.f):x.pr;
    if(link){pr=pr?pr.cloneNode(true):el(dok,"rPr");angabe(pr,RF,"color",{val:"0563C1",themeColor:"hyperlink"});angabe(pr,RF,"u",{val:"single"})}
    const s=pr?new XMLSerializer().serializeToString(pr):"-";
    if(!run||s!==schl){run=el(dok,"r");if(pr)run.appendChild(pr===x.pr?pr.cloneNode(true):pr);ziel.appendChild(run);schl=s;tx=null}
    if(x.c==="\ufffc"){tx=null;
      if(x.neu){const d=await K.bildNeu(x.bild);if(d)run.appendChild(d)}
      else{const d=x.k;if(x.bild&&x.bildAlt&&x.bild.w&&bildGr(x)!==x.bildAlt.w+"x"+x.bildAlt.h)K.bildGroesse(d,x.bild.w,x.bild.h);run.appendChild(d)}
      continue}
    if(x.c===""){tx=null;run.appendChild(x.k);continue}
    if(x.c==="\t"){tx=null;run.appendChild(x.k||el(dok,"tab"));continue}
    if(x.c==="\n"){tx=null;run.appendChild(x.k||el(dok,"br"));continue}
    if(x.k){tx=null;run.appendChild(x.k);continue}
    if(!tx){tx=el(dok,"t");tx.setAttributeNS("http://www.w3.org/XML/1998/namespace","xml:space","preserve");run.appendChild(tx)}
    tx.textContent+=x.nb?"\u00a0":x.c;
  }
}
/* ---- 8. Alles zusammen: Änderungen aus dem HTML in die Word-Datei schreiben ----
   alt: Datei, aus der das HTML kam. jetzt: neuster Stand in OneDrive (oder dieselbe Datei). vorher/nachher: <body>-Elemente. Gibt {buf, geaendert, text} zurück. */
async function schreiben(alt,jetzt,vorher,nachher){
  const J=await lesen(jetzt||alt),dok=J.dok,L=J.L,gleicheDatei=!jetzt||jetzt===alt,Ad=gleicheDatei?dok:(await lesen(alt)).dok;
  const Pa=absaetze(Ad),Pj=gleicheDatei?Pa:absaetze(dok),zu=gleicheDatei?i=>Pa[i]:zuordnen(Pa,Pj);
  const Ba=bilder(Ad),bildNr=new Map();
  if(gleicheDatei)Ba.forEach((b,i)=>bildNr.set(b,i));else{const Bj=bilder(dok),k=b=>{const m=/r:(?:embed|id)="([^"]+)"/.exec(new XMLSerializer().serializeToString(b));return m?m[1]:""},frei=new Set(Bj);Ba.forEach((b,i)=>{const x=[...frei].find(y=>k(y)===k(b));if(x){frei.delete(x);bildNr.set(x,i)}})}
  const K=await werkzeug(L,dok);
  const BV=bloecke(vorher),BN=bloecke(nachher),alleV=[];
  const sammle=S=>{for(const b of S)if(b.t==="p"){if(b.w!==null&&b.w!==undefined)alleV.push(b)}else if(b.t==="tab")for(const z of b.el.querySelectorAll("td,th"))if(z.closest("table")===b.el)sammle(bloecke(z,null,[],ausr(z)))};
  sammle(BV);
  const V=new Map(alleV.map(b=>[b.w,b])),benutzt=new Set(),neueP=new Set();let n=0;
  const vorlagen=vorlagenVon(alleV,zu);
  const teileVon=p=>teile(p,bildNr);
  K.schriftVon=T=>{const z=new Map();let best=null,m=0;for(const x of T)if(x.c&&x.c!=="\ufffc"){const a=(z.get(x.pr)||0)+1;z.set(x.pr,a);if(a>m){m=a;best=x.pr}}return best};
  const schriftP=p=>p?K.schriftVon(teileVon(p)):null;
  /* einen vorhandenen Absatz ändern */
  async function aendern(p,b){
    const v=V.get(b.w);if(sig(v)===sig(b))return;n++;
    if(v.art!==b.art||(v.li&&b.li&&v.li.art!==b.li.art)){const q=vorlagen(b,null);const neu=pPrVon(q,b);const a=kind(p,"pPr"),sect=kind(a,"sectPr");if(a)a.remove();if(sect){if(kind(neu,"sectPr"))kind(neu,"sectPr").remove();neu.appendChild(sect)}p.insertBefore(neu,p.firstChild);
      const T=teileVon(p);await fuellen(K,p,T.map(x=>x.c?{...x,pr:b.art[0]==="h"||v.art[0]==="h"?null:x.pr}:x),v.Z,b.Z,schriftP(q));return}
    let pr=kind(p,"pPr");
    if(v.jc!==b.jc){if(!pr){pr=el(dok,"pPr");p.insertBefore(pr,p.firstChild)}angabe(pr,PF,"jc",{val:b.jc==="c"?"center":b.jc==="r"?"right":"left"})}
    if(v.li&&b.li&&v.li.stufe!==b.li.stufe){if(!pr){pr=el(dok,"pPr");p.insertBefore(pr,p.firstChild)}K.stufe(pr,b.li.stufe-v.li.stufe)}
    if(v.Z.length!==b.Z.length||v.Z.some((z,i)=>z.c!==b.Z[i].c||!gleichF(z.f,b.Z[i].f)||z.bild&&(bildId(z)!==bildId(b.Z[i])||bildGr(z)!==bildGr(b.Z[i])))){
      const altText=v.Z.map(z=>z.c).join("");await fuellen(K,p,teileVon(p),v.Z,b.Z,null);
      if(v.art[0]==="h")K.verzeichnis(p,altText,b.Z.map(z=>z.c).join(""))}
  }
  function pPrVon(q,b){
    const pr=q&&kind(q,"pPr")?kind(q,"pPr").cloneNode(true):el(dok,"pPr");
    for(const x of ["sectPr","pageBreakBefore","pPrChange"])angabe(pr,PF,x,null);
    if(!q)K.stil(pr,b);
    if(b.li&&q&&q.pkStufe!==undefined&&q.pkStufe!==b.li.stufe)K.stufe(pr,b.li.stufe-q.pkStufe);
    if(b.jc)angabe(pr,PF,"jc",{val:b.jc==="c"?"center":"right"});
    return pr;
  }
  async function neuerAbsatz(b,vor){
    const doppelt=b.w!==null&&b.w!==undefined?zu(b.w):null,q=doppelt||vorlagen(b,vor),p=el(dok,"p");n++;
    p.appendChild(pPrVon(q,b));neueP.add(p);
    /* geteilter Absatz: Schrift aus dem alten übernehmen */
    if(doppelt&&V.has(b.w)){const v=V.get(b.w),T=teileVon(doppelt.pkAlt||doppelt).filter(x=>x.c&&x.c!=="\ufffc").map(x=>({...x,k:x.k?x.k.cloneNode(true):undefined}));
      const M=gleich(b.Z,v.Z,bildId,bildId);if(M.size>b.Z.length/3){const TT=[],BB=[],VT=gleich(v.Z,T,bildId,bildId);[...M.keys()].sort((x,y)=>x-y).forEach(i=>{const j=VT.get(M.get(i));if(j!==undefined){TT.push(T[j]);BB.push(v.Z[M.get(i)])}});await fuellen(K,p,TT,BB,b.Z,schriftP(doppelt));return p}}
    await fuellen(K,p,[],[],b.Z,schriftP(q));return p;
  }
  /* geteilte Absätze lesen den alten Inhalt: Kopie aufheben, bevor er geändert wird */
  const zaehl=new Map(),alleN=[];const sammleN=S=>{for(const b of S)if(b.t==="p"){alleN.push(b);if(b.w!==null&&b.w!==undefined)zaehl.set(b.w,(zaehl.get(b.w)||0)+1)}else if(b.t==="tab")for(const z of b.el.querySelectorAll("td,th"))if(z.closest("table")===b.el)sammleN(bloecke(z,null,[],ausr(z)))};sammleN(BN);
  for(const [w,k] of zaehl)if(k>1){const p=zu(w);if(p)p.pkAlt=p.cloneNode(true)}
  const vorDem=(a,b)=>!!(a.compareDocumentPosition(b)&4);
  async function folge(S,behaelter,start){
    let cur=start||null;
    const rein=x=>{if(cur)cur.after(x);else{const f=[...behaelter.children].find(c=>!["tcPr","sectPr"].includes(c.localName)&&(ist(c,"p")||ist(c,"tbl")||ist(c,"sdt")));if(f)behaelter.insertBefore(x,f);else{const s=kind(behaelter,"sectPr");if(s)behaelter.insertBefore(x,s);else behaelter.appendChild(x)}}cur=x};
    /* vor dem ersten bekannten Absatz eingefügt: direkt davor, nicht an den Anfang der Datei (dort sind Deckblatt und Verzeichnis) */
    if(!cur){const erst=S.find(b=>b.t==="p"?b.w!==null&&b.w!==undefined&&V.has(b.w)&&zu(b.w):b.t==="tab"&&tabVon(b.el));
      if(erst&&S.indexOf(erst)>0){const k=erst.t==="p"?zu(erst.w):tabVon(erst.el);if(k&&k.previousElementSibling&&!["tcPr"].includes(k.previousElementSibling.localName))cur=k.previousElementSibling}
      else if(!erst&&behaelter===kind(dok.documentElement,"body")){const x=[...behaelter.children].filter(c=>c.localName!=="sectPr").pop();if(x)cur=x}}
    for(const b of S){
      if(b.t==="hr"){const p=el(dok,"p"),pr=el(dok,"pPr"),bd=el(dok,"pBdr");bd.appendChild(el(dok,"bottom",{val:"single",sz:6,space:1,color:"auto"}));pr.appendChild(bd);p.appendChild(pr);rein(p);n++;continue}
      if(b.t==="tab"){const t=tabVon(b.el);if(!t&&imWordWeg(b.el,"table"))continue;if(t){if(cur&&!vorDem(cur,t)&&cur!==t){t.remove();rein(t)}else cur=t;await tabelle(b.el,t)}else{const t2=await tabelleNeu(b.el);rein(t2);/* nach einer Tabelle verlangt Word einen Absatz */}
        continue}
      const da=b.w!==null&&b.w!==undefined&&V.has(b.w)&&!benutzt.has(b.w)?zu(b.w):null;
      /* im Word inzwischen gelöscht: bleibt gelöscht, ausser der Absatz wurde hier geändert */
      if(!da&&b.w!==null&&b.w!==undefined&&V.has(b.w)&&!benutzt.has(b.w)){benutzt.add(b.w);if(sig(V.get(b.w))===sig(b))continue}
      if(da){benutzt.add(b.w);if(cur&&cur!==da&&!vorDem(cur,da)&&!cur.contains(da)){da.remove();rein(da);n++}else cur=da;await aendern(da,b)}
      else{
        /* leere Zelle: den leeren Absatz füllen, den es dort schon gibt */
        const leer=ist(behaelter,"tc")&&!cur?kinder(behaelter,"p").find(p=>!teileVon(p).some(x=>x.c)&&![...benutzt].some(w=>zu(w)===p)):null;
        if(leer){n++;await fuellen(K,leer,[],[],b.Z,schriftP(leer)||schriftP(vorlagen(b,null)));if(b.jc){let pr=kind(leer,"pPr");if(!pr){pr=el(dok,"pPr");leer.insertBefore(pr,leer.firstChild)}angabe(pr,PF,"jc",{val:b.jc==="c"?"center":"right"})}cur=leer;continue}
        rein(await neuerAbsatz(b,cur));
      }
    }
    return cur;
  }
  const zelleVon=z=>{const w=z.getAttribute("data-wz");if(w===null)return null;const p=zu(+w);for(let x=p&&p.parentElement;x;x=x.parentElement)if(ist(x,"tc"))return x;return null};
  function tabVon(t){for(const z of t.querySelectorAll("[data-wz]"))if(z.closest("table")===t){const tc=zelleVon(z);if(tc)for(let x=tc.parentElement;x;x=x.parentElement)if(ist(x,"tbl"))return x}return null}
  /* Tabelle oder Zeile, die es im Word nicht mehr gibt und die hier unverändert ist */
  const imWordWeg=(e,was)=>{const z=[...e.querySelectorAll("[data-wz]")][0]||(e.hasAttribute&&e.hasAttribute("data-wz")?e:null);if(!z||zelleVon(z))return false;const v=vorher.querySelector('[data-wz="'+z.getAttribute("data-wz")+'"]'),q=v&&v.closest(was);return !!q&&q.textContent===e.textContent};
  const zeilen=t=>[...t.rows].filter(r=>r.closest("table")===t);
  const leereZelle=tc=>{const c=tc.cloneNode(true),ps=kinder(c,"p");[...c.children].forEach(x=>{if(x.localName!=="tcPr"&&x!==ps[0])x.remove()});if(ps[0])[...ps[0].children].forEach(x=>{if(x.localName!=="pPr")x.remove()});else c.appendChild(el(dok,"p"));const tp=kind(c,"tcPr");if(tp)for(const k of ["vMerge","gridSpan"])kinder(tp,k).forEach(x=>x.remove());return c};
  async function tabelle(t,tbl){
    const Z=zeilen(t);let vorZ=null,spalten=false;const gesehen=new Set();
    for(const r of Z){
      const zs=[...r.cells];let tr=null;for(const z of zs){const tc=zelleVon(z);if(tc&&ist(tc.parentElement,"tr")){tr=tc.parentElement;break}}
      if(tr&&gesehen.has(tr))tr=null;else if(!tr&&imWordWeg(r,"tr"))continue;
      if(!tr){n++;const q=vorZ||kinder(tbl,"tr")[0];tr=el(dok,"tr");const tp=kind(q,"trPr");if(tp){const c=tp.cloneNode(true);kinder(c,"tblHeader").forEach(x=>x.remove());if(c.children.length)tr.appendChild(c)}
        const qz=kinder(q,"tc");for(let i=0;i<zs.length;i++){const c=leereZelle(qz[Math.min(i,qz.length-1)]);tr.appendChild(c)}
        if(vorZ)vorZ.after(tr);else{const e=kinder(tbl,"tr")[0];tbl.insertBefore(tr,e||null)}
        const neu=kinder(tr,"tc");for(let i=0;i<zs.length;i++)await folge(bloecke(zs[i],null,[],ausr(zs[i])),neu[i],null);
      }else{
        let vorC=null;const da=new Set();
        for(const z of zs){let tc=zelleVon(z);if(tc&&(tc.parentElement!==tr||da.has(tc)))tc=null;
          if(!tc){n++;spalten=true;tc=leereZelle(vorC||kinder(tr,"tc")[0]);if(vorC)vorC.after(tc);else tr.insertBefore(tc,kinder(tr,"tc")[0]||null)}
          da.add(tc);vorC=tc;await folge(bloecke(z,null,[],ausr(z)),tc,null)}
        /* Zellen, die es im Text vorher gab und jetzt nicht mehr */
        for(const tc of kinder(tr,"tc"))if(!da.has(tc)&&warDa(tc)){tc.remove();spalten=true;n++}
      }
      gesehen.add(tr);vorZ=tr;
    }
    for(const tr of kinder(tbl,"tr"))if(!gesehen.has(tr)&&warDa(tr)){tr.remove();n++}
    if(spalten)gitter(tbl);
  }
  /* war dieser Teil der Tabelle im HTML vorher sichtbar? (Fortsetzungen verbundener Zellen und Neues aus dem Word nicht löschen) */
  const zellenV=new Set([...vorher.querySelectorAll("[data-wz]")].map(zelleVon).filter(Boolean));
  function warDa(x){return ist(x,"tc")?zellenV.has(x):kinder(x,"tc").some(c=>zellenV.has(c))}
  function gitter(tbl){
    const g=kind(tbl,"tblGrid"),R0=kinder(tbl,"tr"),breit=Math.max(1,...R0.map(r=>kinder(r,"tc").reduce((a,c)=>a+(+wert(kind(kind(c,"tcPr"),"gridSpan"))||1),0)));if(!g)return;
    const alt=kinder(g,"gridCol").map(c=>+wert(c,"w")||1000),ganz=alt.reduce((a,b)=>a+b,0)||9000,w=Math.floor(ganz/breit);
    while(g.firstChild)g.firstChild.remove();for(let i=0;i<breit;i++)g.appendChild(el(dok,"gridCol",{w}));
    for(const r of R0)for(const c of kinder(r,"tc")){const tp=kind(c,"tcPr"),tw=kind(tp,"tcW");if(tw&&wert(tw,"type")==="dxa")tw.setAttributeNS(W,"w:w",String(w*(+wert(kind(tp,"gridSpan"))||1)))}
  }
  async function tabelleNeu(t){
    n++;const Z=zeilen(t),sp=Math.max(1,...Z.map(r=>r.cells.length)),breit=K.textbreite,tbl=el(dok,"tbl"),pr=el(dok,"tblPr"),muster=dok.getElementsByTagNameNS(W,"tbl")[0],mst=muster&&kind(kind(muster,"tblPr"),"tblStyle");
    if(mst)pr.appendChild(mst.cloneNode(true));
    pr.appendChild(el(dok,"tblW",{w:breit,type:"dxa"}));const bd=el(dok,"tblBorders");for(const k of ["top","left","bottom","right","insideH","insideV"])bd.appendChild(el(dok,k,{val:"single",sz:4,space:0,color:"BFBFBF"}));pr.appendChild(bd);
    pr.appendChild(el(dok,"tblLayout",{type:"fixed"}));tbl.appendChild(pr);
    const g=el(dok,"tblGrid"),w=Math.floor(breit/sp);for(let i=0;i<sp;i++)g.appendChild(el(dok,"gridCol",{w}));tbl.appendChild(g);
    for(const r of Z){const tr=el(dok,"tr");tbl.appendChild(tr);for(let i=0;i<sp;i++){const z=r.cells[i],tc=el(dok,"tc"),tp=el(dok,"tcPr");tp.appendChild(el(dok,"tcW",{w,type:"dxa"}));tc.appendChild(tp);tr.appendChild(tc);
      const S=z?bloecke(z,null,[],ausr(z)):[];if(z&&z.tagName==="TH")S.forEach(b=>b.t==="p"&&(b.Z=b.Z.map(x=>({...x,f:{...x.f,b:1}}))));
      if(S.length)await folge(S,tc,null);if(!tc.lastElementChild||!ist(tc.lastElementChild,"p"))tc.appendChild(el(dok,"p"))}}
    return tbl;
  }
  await folge(BN,kind(dok.documentElement,"body"),null);
  /* Gelöschtes entfernen: nur, was vorher im HTML zu sehen war */
  for(const b of alleV){
    if(benutzt.has(b.w))continue;const p=zu(b.w);if(!p||!p.isConnected&&!dok.contains(p))continue;if(neueP.has(p))continue;
    n++;const pr=kind(p,"pPr"),eltern=p.parentElement;
    /* Word ändert denselben Absatz gerade? Dann nicht löschen, damit nichts verloren geht */
    if(!gleicheDatei){const jetztT=teileVon(p).map(x=>x.c).join(""),altT=teile(Pa[b.w],new Map()).map(x=>x.c).join("");if(jetztT!==altT){n--;continue}}
    if(kind(pr,"sectPr")||ist(eltern,"tc")&&kinder(eltern,"p").length<2||eltern&&!eltern.parentElement){[...p.childNodes].forEach(c=>{if(c!==pr)c.remove()});continue}
    /* Textmarken (z. B. für das Verzeichnis) nicht halb löschen */
    p.remove();
  }
  textmarken(dok);
  /* Regeln von Word: nach einer Tabelle steht ein Absatz, jede Zelle endet mit einem Absatz */
  for(const t of [...dok.getElementsByTagNameNS(W,"tbl")]){const x=t.nextElementSibling;if(!x||ist(x,"sectPr")||ist(x,"tbl"))t.after(el(dok,"p"))}
  for(const tc of dok.getElementsByTagNameNS(W,"tc"))if(!ist(tc.lastElementChild,"p"))tc.appendChild(el(dok,"p"));
  if(!n)return {buf:null,geaendert:0};
  await K.fertig();
  await setz(L,"word/document.xml",text(dok));
  return {buf:zipSchreiben(L),geaendert:n};
}
/* Anfang und Ende einer Textmarke müssen beide da sein */
function textmarken(dok){
  const a=[...dok.getElementsByTagNameNS(W,"bookmarkStart")],e=[...dok.getElementsByTagNameNS(W,"bookmarkEnd")],A1=new Set(a.map(x=>wert(x,"id"))),E1=new Set(e.map(x=>wert(x,"id")));
  a.forEach(x=>{if(!E1.has(wert(x,"id")))x.remove()});e.forEach(x=>{if(!A1.has(wert(x,"id")))x.remove()});
}
/* Absätze der alten Datei in der neuen finden: zuerst über die feste Nummer (paraId), sonst über den Text */
function zuordnen(Pa,Pj){
  const id=p=>p.getAttributeNS(W14,"paraId")||"",tx=p=>{let s="";for(const t of p.getElementsByTagNameNS(W,"t"))s+=t.textContent;return s.replace(/\s+/g," ").trim()};
  const J=new Map(),zaehlA=new Map();Pj.forEach((p,i)=>{const k=id(p);if(k&&!J.has(k))J.set(k,i)});Pa.forEach(p=>{const k=id(p);if(k)zaehlA.set(k,(zaehlA.get(k)||0)+1)});
  const M=new Array(Pa.length).fill(-1),frei=new Set(Pj.keys());
  Pa.forEach((p,i)=>{const k=id(p);if(k&&zaehlA.get(k)===1&&J.has(k)&&frei.has(J.get(k))){M[i]=J.get(k);frei.delete(J.get(k))}});
  /* Rest: gleicher Text, in der gleichen Reihenfolge */
  const ta=Pa.map(tx),tj=Pj.map(tx);let ab=0;
  for(let i=0;i<Pa.length;i++){if(M[i]>=0){ab=Math.max(ab,M[i]+1);continue}
    for(let j=ab;j<Pj.length;j++)if(frei.has(j)&&tj[j]===ta[i]&&(ta[i]||j===ab)){M[i]=j;frei.delete(j);ab=j+1;break}}
  return i=>M[i]>=0?Pj[M[i]]:null;
}
/* Vorlage für neue Absätze: der nächste Absatz der gleichen Art davor, sonst der erste in der Datei */
function vorlagenVon(alleV,zu){
  const passt=(v,b)=>v.art===b.art&&(!b.li||v.li&&v.li.art===b.li.art)&&v.Z.some(z=>z.c.trim()&&!z.bild);
  return (b,vor)=>{
    const K=alleV.filter(v=>passt(v,b)).map(v=>{const p=zu(v.w);if(p&&v.li)p.pkStufe=v.li.stufe;return p}).filter(p=>p&&(p.isConnected||p.ownerDocument.contains(p)));
    if(!K.length)return null;if(!vor)return K[0];
    let best=null;for(const p of K){if(p===vor||vor.compareDocumentPosition(p)&2||vor.contains(p))best=p;else return best||p}return best||K[0];
  };
}
/* ---- 9. Vorlagen, Listen, Links und Bilder der Datei ---- */
async function werkzeug(L,dok){
  const relN="word/_rels/document.xml.rels",rel=xml(await liesText(L,relN)||`<Relationships xmlns="${PR}"/>`,"Verknüpfungen"),stileT=await liesText(L,"word/styles.xml"),stile=stileT?xml(stileT,"Vorlagen"):null,numT=await liesText(L,"word/numbering.xml");
  let num=numT?xml(numT,"Listen"):null,relNeu=false,numNeu=false,artNeu=false;const links=new Map(),neueListen=new Map();
  const nr=()=>{const s=new Set([...rel.documentElement.children].map(x=>x.getAttribute("Id")));let i=1;while(s.has("rIdPk"+i))i++;return "rIdPk"+i};
  const verkn=(typ,ziel,aussen)=>{const e=rel.createElementNS(PR,"Relationship"),id=nr();e.setAttribute("Id",id);e.setAttribute("Type","http://schemas.openxmlformats.org/officeDocument/2006/relationships/"+typ);e.setAttribute("Target",ziel);if(aussen)e.setAttribute("TargetMode","External");rel.documentElement.appendChild(e);relNeu=true;return id};
  const stilNach=namen=>{if(!stile)return null;for(const s of stile.getElementsByTagNameNS(W,"style"))if(wert(s,"type")==="paragraph"&&namen.includes(String(wert(kind(s,"name"))||"").toLowerCase()))return wert(s,"styleId");return null};
  const sect=kind(kind(dok.documentElement,"body"),"sectPr"),sz=kind(sect,"pgSz"),mar=kind(sect,"pgMar"),textbreite=Math.max(3000,(+wert(sz,"w")||11906)-(+wert(mar,"left")||1417)-(+wert(mar,"right")||1417));
  const numVonStil=id=>{for(let k=0;id&&stile&&k<12;k++){const s=[...stile.getElementsByTagNameNS(W,"style")].find(x=>wert(x,"styleId")===id);if(!s)return null;const n=kind(kind(s,"pPr"),"numPr");if(n)return n;id=wert(kind(s,"basedOn"))}return null};
  function listeId(art){   /* Nummer einer passenden Liste: vorhandene Punkte-Liste, für Zahlen eine neue, die bei 1 anfängt */
    if(neueListen.has(art))return neueListen.get(art);
    if(!num){num=xml(`<w:numbering xmlns:w="${W}"/>`,"Listen");verkn("numbering","numbering.xml");artNeu=true}
    const wurzel=num.documentElement,abs=kinder(wurzel,"abstractNum"),fmt=a=>wert(kind(kinder(a,"lvl").find(l=>wert(l,"ilvl")==="0"),"numFmt")),will=art==="OL"?"decimal":"bullet";
    let a=abs.find(x=>fmt(x)===will);
    if(!a){a=el(num,"abstractNum",{abstractNumId:Math.max(-1,...abs.map(x=>+wert(x,"abstractNumId")))+1});a.appendChild(el(num,"multiLevelType",{val:"hybridMultilevel"}));
      for(let i=0;i<9;i++){const l=el(num,"lvl",{ilvl:i});l.appendChild(el(num,"start",{val:1}));l.appendChild(el(num,"numFmt",{val:will}));l.appendChild(el(num,"lvlText",{val:art==="OL"?"%"+(i+1)+".":["•","–","•"][i%3]}));l.appendChild(el(num,"lvlJc",{val:"left"}));const pp=el(num,"pPr");pp.appendChild(el(num,"ind",{left:720*(i+1),hanging:360}));l.appendChild(pp);a.appendChild(l)}
      wurzel.insertBefore(a,kinder(wurzel,"num")[0]||null)}
    const id=Math.max(0,...kinder(wurzel,"num").map(x=>+wert(x,"numId")))+1,x=el(num,"num",{numId:id});x.appendChild(el(num,"abstractNumId",{val:wert(a,"abstractNumId")}));
    if(art==="OL"){const o=el(num,"lvlOverride",{ilvl:0});o.appendChild(el(num,"startOverride",{val:1}));x.appendChild(o)}
    const nach=kinder(wurzel,"num").pop();if(nach)nach.after(x);else a.after(x);
    numNeu=true;neueListen.set(art,id);return id;
  }
  const K={dok,textbreite,schriftVon:()=>null,
    linkNr(u){if(!links.has(u))links.set(u,verkn("hyperlink",u,true));return links.get(u)},
    /* Art ohne Vorbild in der Datei: Vorlage von Word nehmen */
    stil(pr,b){
      const m=/^h(\d)$/.exec(b.art);
      if(m){const st=stilNach(["heading "+Math.max(1,+m[1]-1),"überschrift "+Math.max(1,+m[1]-1)]);if(st)angabe(pr,PF,"pStyle",{val:st});else angabe(pr,PF,"outlineLvl",{val:Math.max(0,+m[1]-2)})}
      else if(b.art==="cap"){const st=stilNach(["caption","beschriftung"]);if(st)angabe(pr,PF,"pStyle",{val:st})}
      else if(b.art==="li"){const n=el(dok,"numPr");n.appendChild(el(dok,"ilvl",{val:Math.min(8,b.li.stufe)}));n.appendChild(el(dok,"numId",{val:listeId(b.li.art)}));angabe(pr,PF,"numPr",null);let v=null;for(const c of pr.children)if(PF.indexOf(c.localName)>PF.indexOf("numPr")){v=c;break}pr.insertBefore(n,v)}
    },
    stufe(pr,um){
      let n=kind(pr,"numPr");if(!n){const v=numVonStil(wert(kind(pr,"pStyle")));n=el(dok,"numPr");n.appendChild(el(dok,"ilvl",{val:v&&wert(kind(v,"ilvl"))||0}));n.appendChild(el(dok,"numId",{val:v&&wert(kind(v,"numId"))||listeId("UL")}));let x=null;for(const c of pr.children)if(PF.indexOf(c.localName)>PF.indexOf("numPr")){x=c;break}pr.insertBefore(n,x)}
      let i=kind(n,"ilvl");if(!i){i=el(dok,"ilvl",{val:0});n.insertBefore(i,n.firstChild)}
      i.setAttributeNS(W,"w:val",String(Math.max(0,Math.min(8,(+wert(i)||0)+um))));
      const ind=kind(pr,"ind");if(ind)ind.remove();   /* sonst bleibt der alte Einzug */
    },
    async bildNeu(b){
      const m=/^data:image\/(png|jpe?g|gif);base64,(.+)$/i.exec(b.src);let u,end;
      if(m){end=m[1].toLowerCase()==="png"?"png":m[1].toLowerCase()==="gif"?"gif":"jpeg";const s=atob(m[2]);u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i)}
      else{try{const r=await fetch(b.src);if(!r.ok)throw 0;u=new Uint8Array(await r.arrayBuffer());end="jpeg"}catch(e){return null}}
      let k=1;while(L.some(x=>x.name==="word/media/pk"+k+"."+end))k++;
      await setz(L,"word/media/pk"+k+"."+end,u,false);await K.dateiart(end);
      let w=b.w,h=b.h;if(!w||!h){const g=await new Promise(z=>{const i=new Image();i.onload=()=>z([i.naturalWidth,i.naturalHeight]);i.onerror=()=>z([400,300]);i.src=b.src});h=w?Math.round(w*g[1]/g[0]):g[1];w=w||g[0]}
      const max=textbreite*635;let cx=Math.round(w*9525),cy=Math.round(h*9525);if(cx>max){cy=Math.round(cy*max/cx);cx=max}
      const id=verkn("image","media/pk"+k+"."+end),no=900+Math.max(0,...[...dok.getElementsByTagNameNS(WP,"docPr")].map(x=>+x.getAttribute("id")||0).filter(x=>x<1e9))+k;
      const x=xml(`<w:drawing xmlns:w="${W}" xmlns:wp="${WP}" xmlns:a="${A}" xmlns:pic="${PIC}" xmlns:r="${R}"><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${no}" name="Bild ${no}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="${PIC}"><pic:pic><pic:nvPicPr><pic:cNvPr id="${no}" name="Bild ${no}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>`,"Bild");
      if(b.alt)x.getElementsByTagNameNS(WP,"docPr")[0].setAttribute("descr",b.alt);
      return dok.importNode(x.documentElement,true);
    },
    bildGroesse(d,w,h){
      const max=textbreite*635,e=d.getElementsByTagNameNS(WP,"extent")[0];if(!e)return;const ax=+e.getAttribute("cx")||1,ay=+e.getAttribute("cy")||1;let cx=Math.min(max,Math.round(w*9525)),cy=Math.round(cx*ay/ax);
      e.setAttribute("cx",cx);e.setAttribute("cy",cy);for(const x of d.getElementsByTagNameNS(A,"ext"))if(x.hasAttribute("cx")&&x.parentElement.localName==="xfrm"){x.setAttribute("cx",cx);x.setAttribute("cy",cy)}
    },
    async dateiart(end){const n="[Content_Types].xml",d=xml(await liesText(L,n),"Dateiarten"),da=[...d.documentElement.children].some(x=>x.localName==="Default"&&String(x.getAttribute("Extension")).toLowerCase()===end);
      if(!da){const e=d.createElementNS(d.documentElement.namespaceURI,"Default");e.setAttribute("Extension",end);e.setAttribute("ContentType","image/"+end);d.documentElement.insertBefore(e,d.documentElement.firstChild);await setz(L,n,text(d))}},
    /* Titel geändert: im Inhaltsverzeichnis den gleichen Eintrag nachführen (Seitenzahlen rechnet Word selber neu) */
    verzeichnis(p,alt,neu){
      const m=[...p.getElementsByTagNameNS(W,"bookmarkStart")].map(x=>wert(x,"name")).filter(x=>/^_Toc/.test(x||""));if(!m.length)return;
      for(const h of dok.getElementsByTagNameNS(W,"hyperlink")){if(!m.includes(wert(h,"anchor")))continue;
        const T=[...h.getElementsByTagNameNS(W,"t")],ganz=T.map(t=>t.textContent).join(""),i=ganz.indexOf(alt);if(i<0)continue;let pos=0,erst=true;
        for(const t of T){const l=t.textContent.length,a=Math.max(0,i-pos),b=Math.min(l,i+alt.length-pos);if(b>a){t.textContent=t.textContent.slice(0,a)+(erst?neu:"")+t.textContent.slice(b);t.setAttributeNS("http://www.w3.org/XML/1998/namespace","xml:space","preserve");erst=false}pos+=l}}
    },
    async fertig(){
      if(relNeu)await setz(L,relN,text(rel));if(numNeu)await setz(L,"word/numbering.xml",text(num));
      if(artNeu){const n="[Content_Types].xml",d=xml(await liesText(L,n),"Dateiarten"),e=d.createElementNS(d.documentElement.namespaceURI,"Override");e.setAttribute("PartName","/word/numbering.xml");e.setAttribute("ContentType","application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml");d.documentElement.appendChild(e);await setz(L,n,text(d))}
    }};
  return K;
}
window.PKWord={markiert,marken,schreiben,zipLesen,geht:typeof DecompressionStream!=="undefined"&&typeof CompressionStream!=="undefined"};
})();
