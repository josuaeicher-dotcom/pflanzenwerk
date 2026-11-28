/*AI-SHARED*/
/* «Angaben automatisch ausfüllen»: gleicher Code in der Seite (Claude-Version) und im Cloudflare-Dienst (worker.js).
   1) GBIF prüft den Namen (gibt es die Pflanze? Familie? heute gültiger Name?)  2) KI füllt aus  3) aiNorm prüft und säubert streng:
   nur erlaubte Werte, gleiche Schreibweise wie die Listen, Unsicheres («?», «unbekannt») fällt weg, Giftigkeit nach BfR-Liste. */
const AI_DATA=__AI_DATA__;
const aiFold=s=>String(s||"").toLowerCase().replace(/ß/g,"ss").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/×/g,"x").replace(/\s+/g," ").trim();
/* botanischer Kern ohne Sorte, Gruppe oder Zusatz: «Tulipa Gruppen» → «Tulipa», «Acer palmatum 'Dissectum'» → «Acer palmatum» */
function aiBase(la){
  const w=String(la||"").replace(/['‘’"«»].*$/,"").replace(/\([^)]*\)/g," ").trim().split(/\s+/).filter(Boolean),o=[];
  if(!w.length)return "";o.push(w[0]);
  if(/^[x×]$/i.test(w[1]||"")&&/^[a-z][a-z-]+$/.test(w[2]||""))o.push("×",w[2]);
  else if(/^[a-z][a-z-]+$/.test(w[1]||"")&&!/^(var|subsp|ssp|f|cv|gruppe|gruppen|hybriden|cultivars)\.?$/i.test(w[1])){o.push(w[1]);
    if(/^(subsp|ssp|var)\.?$/.test(w[2]||"")&&/^[a-z][a-z-]+$/.test(w[3]||""))o.push(/^var/.test(w[2])?"var.":"subsp.",w[3])}
  return o.join(" ");
}
function aiHit(la,list){const f=aiFold(aiBase(la));if(!f)return null;return list.find(x=>{const k=aiFold(Array.isArray(x)?x[0]:x);return f===k||f.startsWith(k+" ")})||null}
/* GBIF (frei, ohne Schlüssel): Name prüfen. Gibt null zurück, wenn GBIF nicht erreichbar ist (dann ohne Prüfung weiter). */
async function aiFacts(la){
  const b=aiBase(la);if(b.length<3)return null;
  const ctl=typeof AbortController==="function"?new AbortController():null,tm=ctl?setTimeout(()=>ctl.abort(),5000):0;
  try{
    const r=await fetch("https://api.gbif.org/v1/species/match?kingdom=Plantae&name="+encodeURIComponent(b.replace(" × "," x ")),ctl?{signal:ctl.signal}:{});
    if(!r.ok)return null;const j=await r.json();if(!j||typeof j!=="object")return null;
    if(j.matchType==="NONE"||(j.kingdom&&j.kingdom!=="Plantae"))return {none:true};
    const acc=j.status==="SYNONYM"&&j.rank==="SPECIES"&&typeof j.species==="string"&&aiFold(j.species)!==aiFold(b)?j.species:"";
    return {fam:typeof j.family==="string"?j.family:"",acc};
  }catch(e){return null}finally{if(tm)clearTimeout(tm)}
}
const AI_PROMPT=(la,f)=>`Du bist erfahrene Fachperson Gärtner/in EFZ in der Schweiz und füllst eine Pflanzen-Lernkartei für die Lehrabschlussprüfung aus. Pflanze (botanischer Name): «${la}».
${f&&f.fam?`Geprüft in GBIF: Familie ${f.fam}${f.acc?`; heute gültiger Name ${f.acc}`:""}. Verwende diese Familie.
`:""}Antworte NUR mit einem JSON-Objekt, ohne Text davor oder danach. Kurz und sachlich wie im Beispiel, eigene Worte, Schweizer Schreibweise (ss statt ß). Angaben für das Schweizer Mittelland (Freiland, Gärtnerpraxis); bei Zimmer- und Kübelpflanzen für die Kultur bei uns.
WICHTIG: Lieber ein Feld leer lassen ("" bzw. [] bzw. null) als raten. Kein «?», kein «ca.», keine Quellenangaben. Kennst du die Pflanze nicht sicher, antworte nur {"unbekannt":true}.
Felder und erlaubte Werte:
- "la": botanischer Name, korrekt geschrieben (Gattung gross, Art klein, Sorten in einfachen Anführungszeichen)
- "de": gebräuchlicher deutscher Name in der Schweiz
- "syn": höchstens 3 weitere deutsche Namen (Liste), sonst []
- "fam": genau so: "Lateinisch (Deutsch)", z. B. "Rosaceae (Rosengewächse)", "Asteraceae (Korbblütler)", "Lamiaceae (Lippenblütler)"
- "typ": genau einer dieser Werte: ${JSON.stringify(TYPEN)}. Nadelgehölz = Nadelbäume und -sträucher; Strauch = verholzt, mehrtriebig; Staude = mehrjährig, krautig, winterhart; Beet-/Balkonpflanze = bei uns einjährig verwendet; Kübelpflanze = im Sommer draussen, frostfrei überwintern; Zimmerpflanze = ganzjährig im Haus; Wildpflanze = heimische, nicht gepflanzte Wildart
- "tags": nur passende aus ${JSON.stringify(FLOR_T.concat(VERW))}. Frühlings-/Sommer-/Herbstflor nur für Wechselflor-Pflanzen. Vogelgehölz nur für Gehölze mit Vogelnahrung/-schutz. Sonst []
- "hoehe": Höhe × Breite mit Gedankenstrich und Einheit, z. B. "1–2 m × 1–1,5 m", "30–40 cm × 20–30 cm" oder nur Höhe "30–40 cm"
- "farben": Blütenfarben, nur aus ${JSON.stringify(Object.keys(COL))} (gruen = unscheinbare grünliche Blüten). Farne und Pflanzen ohne Blüte: []
- "bluete": Blütezeit [vonMonat, bisMonat] als Zahlen 1–12, z. B. [5,7]; über Neujahr z. B. [11,3]; ganzjährig [1,12]; Farne: null
- "laub": beginnt mit "Immergrün", "Sommergrün", "Wintergrün" oder "Halbimmergrün", dann kurz die Blätter (Form, Farbe, Herbstfärbung)
- "st": Standort nur mit den Buchstaben S (Sonne), H (Halbschatten), A (Schatten), z. B. "S", "SH", "HA"
- "boden": kurz, z. B. "Frisch, humos, durchlässig, kalkarm"
- "verw": Verwendung, kurz, z. B. "Hecke, Solitär, Vogelschutzgehölz"
- "bes": Besonderes, kurz, Teile mit «; » trennen. Ist die Pflanze giftig (BfR, Tox Info Suisse), beginne mit "Giftig (" und den giftigen Teilen, z. B. "Giftig (alle Teile)"; schreibe nichts zu Giftigkeit, wenn du unsicher bist
Beispiel für Abies alba: {"la":"Abies alba","de":"Weisstanne","syn":["Edeltanne","Tanne"],"fam":"Pinaceae (Kieferngewächse)","typ":"Nadelgehölz","tags":[],"hoehe":"30–50 m × 6–10 m","farben":["gruen"],"bluete":[5,5],"laub":"Immergrün, Nadeln unterseits mit 2 weissen Streifen","st":"HA","boden":"Frisch, tiefgründig, lehmig, kalkarm bis neutral","verw":"Forstbaum, Solitär in Parks","bes":"Zapfen aufrecht, zerfallen am Baum; Herzwurzler, sturmfest"}
Beispiel für Helleborus niger: {"la":"Helleborus niger","de":"Christrose","syn":["Schneerose"],"fam":"Ranunculaceae (Hahnenfussgewächse)","typ":"Staude","tags":["Grabbepflanzung"],"hoehe":"20–30 cm × 30–40 cm","farben":["weiss","rosa"],"bluete":[12,3],"laub":"Wintergrün, ledrig, fussförmig geteilt","st":"HA","boden":"Frisch, humos, kalkhaltig, durchlässig","verw":"Gehölzrand, Schattenbeet, Gräber","bes":"Giftig (alle Teile); blüht im Winter; ungern verpflanzt"}`;
const AI_MON={jan:1,feb:2,mar:3,maer:3,apr:4,mai:5,may:5,jun:6,jul:7,aug:8,sep:9,okt:10,oct:10,nov:11,dez:12,dec:12};
const AI_COL={weiss:"weiss",white:"weiss",creme:"weiss",cremeweiss:"weiss",elfenbein:"weiss",gelb:"gelb",yellow:"gelb",goldgelb:"gelb",orange:"orange",rosa:"rosa",pink:"rosa",rose:"rosa",lachs:"rosa",rot:"rot",red:"rot",karminrot:"rot",scharlachrot:"rot",violett:"violett",lila:"violett",purpur:"violett",purple:"violett",violet:"violett",flieder:"violett",blau:"blau",blue:"blau",hellblau:"blau",gruen:"gruen",green:"gruen",gruenlich:"gruen",braun:"braun",brown:"braun",rotbraun:"braun"};
const AI_TYP={nadelbaum:"Nadelgehölz",konifere:"Nadelgehölz",nadelgehoelze:"Nadelgehölz",laubbaum:"Baum",baeume:"Baum",straeucher:"Strauch",kleinstrauch:"Strauch",halbstrauch:"Strauch",kletterer:"Kletterpflanze",schlingpflanze:"Kletterpflanze",gras:"Gras/Farn",ziergras:"Gras/Farn",farn:"Gras/Farn",bambus:"Gras/Farn",zwiebelpflanze:"Zwiebel/Knolle",knollenpflanze:"Zwiebel/Knolle",zwiebel:"Zwiebel/Knolle",geophyt:"Zwiebel/Knolle",kraut:"Kraut/Gemüse",kraeuter:"Kraut/Gemüse",gemuese:"Kraut/Gemüse",gewuerzpflanze:"Kraut/Gemüse",beetpflanze:"Beet-/Balkonpflanze",balkonpflanze:"Beet-/Balkonpflanze",sommerblume:"Beet-/Balkonpflanze",einjaehrige:"Beet-/Balkonpflanze",kuebel:"Kübelpflanze",zimmer:"Zimmerpflanze",kaktus:"Sukkulente",sukkulenten:"Sukkulente",wasser:"Wasserpflanze",sumpfpflanze:"Wasserpflanze",wildkraut:"Wildpflanze",unkraut:"Wildpflanze"};
const aiKey=s=>aiFold(String(s||"").toLowerCase().replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue")).replace(/[^a-z]/g,"");
function aiNorm(o,la,f){
  if(!o||typeof o!=="object"||Array.isArray(o)||o.unbekannt)return null;
  const unsure=v=>/\?|\bunbekannt\b|\bunsicher\b|keine angabe|nicht bekannt|\bk\. ?a\.|\bn\/a\b|\bunknown\b/i.test(v);
  const clean=v=>typeof v==="string"?v.replace(/ß/g,"ss").replace(/\s+/g," ").replace(/\s+([,;])/g,"$1").trim().replace(/[\s.;,]+$/,""):"";
  const up=v=>v?v[0].toUpperCase()+v.slice(1):v;
  const t=(v,n)=>{v=clean(v);return !v||unsure(v)?"":up(v.slice(0,n||200))};
  const segs=(v,n)=>{v=clean(v);if(!v)return "";return up(v.split(/\s*;\s*/).filter(x=>x&&!unsure(x)).join("; ").slice(0,n||300))};
  const L=Object.keys(COL),q=String(la||"");
  const out={la:t(o.la,80),de:t(o.de,80),syn:[],fam:"",typ:"",tags:[],hoehe:"",farben:[],bluete:null,laub:t(o.laub),st:"",boden:t(o.boden),verw:segs(o.verw,200),bes:segs(o.bes,2000)};
  if(out.la&&q&&aiFold(out.la)!==aiFold(q)&&aiFold(aiBase(out.la))!==aiFold(aiBase(q)))out.la="";
  if(out.de&&(aiFold(out.de)===aiFold(q)||aiFold(out.de)===aiFold(out.la)))out.de="";
  /* weitere Namen: einzeln, ohne Doppel, ohne Namen und lateinischen Namen */
  const sy=(Array.isArray(o.syn)?o.syn:typeof o.syn==="string"?[o.syn]:[]).flatMap(x=>typeof x==="string"?x.split(/\s*[,;]\s*/):[]).map(x=>t(x,60)).filter(Boolean);
  const seen=new Set([aiFold(out.de),aiFold(q),aiFold(out.la)]);
  for(const x of sy){const k=aiFold(x);if(!seen.has(k)){seen.add(k);out.syn.push(x)}if(out.syn.length>=3)break}
  /* Pflanzenart und Gruppen: nur erlaubte Werte */
  const typs=TYPEN.map(x=>[aiKey(x),x]);
  if(typeof o.typ==="string"){const k=aiKey(o.typ);out.typ=(typs.find(x=>x[0]===k)||[])[1]||AI_TYP[k]||""}
  const TG=FLOR_T.concat(VERW).map(x=>[aiKey(x),x]);
  for(const x of (Array.isArray(o.tags)?o.tags:[])){const k=aiKey(x),v=(TG.find(y=>y[0]===k)||[])[1];if(v&&!out.tags.includes(v))out.tags.push(v)}
  /* Wuchs: Gedankenstrich, Malzeichen, Einheit nötig */
  let h=clean(o.hoehe).replace(/(\d)\s*(?:-|–|—|bis)\s*(\d)/g,"$1–$2").replace(/\s*[x×*]\s*(?=\d)/gi," × ").replace(/(\d)\.(\d)/g,"$1,$2").replace(/(\d)(cm|m)\b/g,"$1 $2");
  if(/\d/.test(h)&&/\d\s*(cm|m)\b/.test(h)&&!unsure(h)&&h.length<=60)out.hoehe=h;
  /* Farben */
  for(const x of (Array.isArray(o.farben)?o.farben:typeof o.farben==="string"?o.farben.split(/[,;/ ]+/):[])){const v=AI_COL[aiKey(x)]||(L.includes(x)?x:"");if(v&&!out.farben.includes(v))out.farben.push(v)}
  /* Blütezeit: zwei Monate 1–12 (auch Monatsnamen) */
  const mon=v=>{if(typeof v==="number")return v;if(typeof v!=="string")return NaN;if(/^\d+$/.test(v.trim()))return +v;return AI_MON[aiKey(v).slice(0,4)]||AI_MON[aiKey(v).slice(0,3)]||NaN};
  let b=o.bluete;if(b&&!Array.isArray(b)&&typeof b==="object")b=[b.von||b.from,b.bis||b.to];if(typeof b==="number")b=[b,b];
  if(Array.isArray(b)&&b.length===1)b=[b[0],b[0]];
  if(Array.isArray(b)&&b.length===2){const m=b.map(mon);if(m.every(x=>Number.isInteger(x)&&x>=1&&x<=12))out.bluete=m}
  /* Standort */
  if(typeof o.st==="string"){const s=o.st.trim();let r="";
    if(/^[SHA\s,+/\-–]+$/i.test(s))r=s.toUpperCase();
    else{const w=aiFold(s);if(/sonn/.test(w))r+="S";if(/halbschatt/.test(w))r+="H";if(/(^|[^b])schatt/.test(w.replace(/halbschatt\w*/g,"")))r+="A";if(/S/.test(r)&&/A/.test(r)&&/\bbis\b/.test(w))r+="H"}
    out.st=[..."SHA"].filter(c=>r.includes(c)).join("")}
  /* Familie: «Lateinisch (Deutsch)», deutscher Name wie in den Listen */
  const fm=/^([A-Z][a-z]+aceae)\b/.exec(clean(o.fam).replace(/^[a-z]/,c=>c.toUpperCase()));
  let fl=fm?fm[1]:"";
  if(f&&f.fam&&/aceae$/.test(f.fam)&&fl!==f.fam&&(!fl||!AI_DATA.fam[fl]))fl=f.fam;
  if(fl){const dm=/\(([^()]+)\)/.exec(clean(o.fam)),de=AI_DATA.fam[fl]||(fm&&fm[1]===fl&&dm&&!unsure(dm[1])?dm[1].trim():"");out.fam=de?`${fl} (${de})`:fl}
  /* Farne blühen nicht */
  if(out.typ==="Gras/Farn"&&/farn/i.test(out.fam)){out.bluete=null;out.farben=[]}
  /* Laub: Grossbuchstabe am Anfang */
  out.laub=out.laub.replace(/^(immergrün|sommergrün|wintergrün|halbimmergrün)/i,m=>m[0].toUpperCase()+m.slice(1).toLowerCase());
  /* Giftigkeit nach BfR-Liste ergänzen; bei Pflanzen der Tox-Info-Liste «harmlos» erfundene Gift-Hinweise entfernen */
  const gh=aiHit(q||out.la,AI_DATA.giftNot)?null:aiHit(q||out.la,AI_DATA.gift);
  let bs=out.bes?out.bes.split("; "):[];
  if(gh&&!bs.some(x=>/giftig/i.test(x)&&!/ungiftig|nicht giftig/i.test(x)))bs.unshift(`${gh[2]===3?"Stark giftig":"Giftig"} (${gh[1]})`);
  if(!gh&&aiHit(q||out.la,AI_DATA.ok))bs=bs.filter(x=>!(/giftig/i.test(x)&&!/ungiftig|nicht giftig|tier|katze|hund|pferd|vogel|vögel/i.test(x)));
  /* heute gültiger Name (GBIF) */
  if(f&&f.acc&&!bs.some(x=>x.includes(f.acc)))bs.push("heute gültiger Name: "+f.acc);
  out.bes="";for(const x of bs){const n2=out.bes?out.bes+"; "+x:x;if(n2.length>500)break;out.bes=n2}
  const n=["de","fam","typ","hoehe","laub","st","boden","verw","bes"].filter(k=>out[k]).length+(out.bluete?1:0);
  return n>=3&&(out.de||out.fam||out.laub)?out:null;
}
/*/AI-SHARED*/
