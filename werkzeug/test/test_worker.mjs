import W from './w.mjs';
const log=[];let gbif={};let calls=[];
globalThis.caches={default:{match:async()=>null,put:async()=>{}}};
globalThis.fetch=async(u,o)=>{u=String(u.url||u);
  if(u.startsWith('https://api.gbif.org/v1/species/match')){const n=decodeURIComponent(u.split('name=')[1]);calls.push('gbif:'+n);const r=gbif[n];if(r==='ERR')throw new Error('net');return new Response(JSON.stringify(r||{matchType:'NONE'}),{headers:{'content-type':'application/json'}})}
  if(u.startsWith('https://upload.wikimedia.org/')){return new Response(new Uint8Array([1,2,3]),{headers:{'content-type':'image/jpeg'}})}
  throw new Error('unexpected '+u)};
let modelOut={};
const env={ASSETS:{fetch:async()=>new Response('asset')},AI:{run:async(m,inp)=>{calls.push(m);const f=modelOut[m];if(typeof f==='function')return f(inp);if(f instanceof Error)throw f;return f}}};
const post=(path,body,h={})=>W.fetch(new Request('https://x.workers.dev'+path,{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(body)}),env,{waitUntil(){}});
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok',m)};
// 1) messy model answer gets cleaned
gbif={'Taxus baccata':{matchType:'EXACT',kingdom:'Plantae',family:'Taxaceae',status:'ACCEPTED',rank:'SPECIES',species:'Taxus baccata'}};
modelOut={'@cf/openai/gpt-oss-120b':{output_text:'Hier: {"la":"taxus baccata","de":"Eibe","syn":["Gemeine Eibe, Europäische Eibe","Eibe"],"fam":"taxaceae (Eibengewächse)","typ":"nadelbaum","tags":["bienenweide","Heckenpflanze","Vogelgehölz","Quatsch"],"hoehe":"10-15m x 5-8 m","farben":["Gelb","grün"],"bluete":["März","April"],"laub":"immergrün, Nadeln weich","st":"Sonne bis Schatten","boden":"Kalkverträglich.","verw":"Hecke; Formschnitt?","bes":"Sehr schnittverträglich; Alter unbekannt"}'}};
let r=await post('/api/angaben',{la:'Taxus baccata'});let o=await r.json();console.log(JSON.stringify(o));
ok(o.typ==='Nadelgehölz','typ alias');ok(o.hoehe==='10–15 m × 5–8 m','hoehe '+o.hoehe);ok(JSON.stringify(o.farben)==='["gelb","gruen"]','farben');
ok(JSON.stringify(o.bluete)==='[3,4]','bluete monate');ok(o.st==='SHA','st words '+o.st);ok(o.fam==='Taxaceae (Eibengewächse)','fam');
ok(o.syn.join('|')==='Gemeine Eibe|Europäische Eibe','syn '+o.syn);ok(o.tags.join()==='Bienenweide,Heckenpflanze,Vogelgehölz','tags');
ok(/^Stark giftig \(alle Teile ausser rotem Samenmantel\); Sehr schnittverträglich$/.test(o.bes),'gift + unsure drop: '+o.bes);ok(o.verw==='Hecke','verw unsure seg');ok(o.laub.startsWith('Immergrün'),'laub cap');ok(o.boden==='Kalkverträglich','boden dot');
// 2) unknown name in GBIF -> unbekannt, model not called
calls=[];gbif={};r=await post('/api/angaben',{la:'Fantasia nonexista'});o=await r.json();ok(o.unbekannt&&!calls.some(c=>c.startsWith('@cf')),'GBIF NONE -> unbekannt ohne KI');
// 3) GBIF down -> still works; model says unbekannt -> no fallback
calls=[];gbif={'Abies alba':'ERR'};modelOut={'@cf/openai/gpt-oss-120b':{output_text:'{"unbekannt":true}'},'@cf/meta/llama-3.3-70b-instruct-fp8-fast':{response:'{"de":"Erfunden","fam":"Xaceae"}'}};
r=await post('/api/angaben',{la:'Abies alba'});o=await r.json();ok(o.unbekannt&&calls.filter(c=>c.startsWith('@cf')).length===1,'unbekannt -> kein Raten');
// 4) first model errors -> fallback; synonym hint; family override when model family unknown
gbif={'Lycopersicon esculentum var. esculentum':{matchType:'EXACT',kingdom:'Plantae',family:'Solanaceae',status:'SYNONYM',rank:'SPECIES',species:'Solanum lycopersicum'}};
modelOut={'@cf/openai/gpt-oss-120b':new Error('boom'),'@cf/meta/llama-3.3-70b-instruct-fp8-fast':{response:'{"la":"Lycopersicon esculentum","de":"Tomate","fam":"Tomatengewaechse","typ":"Kraut/Gemüse","hoehe":"1–2 m","farben":["gelb"],"bluete":[6,9],"laub":"Sommergrün","st":"S","boden":"humos","verw":"Gemüse","bes":"Grüne Teile giftig"}'}};
r=await post('/api/angaben',{la:'Lycopersicon esculentum var. esculentum'});o=await r.json();console.log(JSON.stringify(o));
ok(o.de==='Tomate','fallback model');ok(o.fam==='Solanaceae (Nachtschattengewächse)','fam from GBIF '+o.fam);ok(/heute gültiger Name: Solanum lycopersicum/.test(o.bes),'synonym');
ok(calls.includes('gbif:Lycopersicon esculentum var. esculentum'),'gbif base name '+calls.filter(c=>c.startsWith('gbif')));
// 5) harmless list removes invented gift
gbif={'Pelargonium':{matchType:'EXACT',kingdom:'Plantae',family:'Geraniaceae',rank:'GENUS',status:'ACCEPTED'}};
modelOut={'@cf/openai/gpt-oss-120b':{output_text:'{"de":"Geranie","fam":"Geraniaceae (Storchschnabelgewächse)","typ":"Beet-/Balkonpflanze","bes":"Giftig (Blätter); Starkzehrer; für Katzen giftig","laub":"Sommergrün","st":"S"}'}};
r=await post('/api/angaben',{la:'Pelargonium Zonale-Gruppe'});o=await r.json();ok(o.bes==='Starkzehrer; Für Katzen giftig'||o.bes==='Starkzehrer; für Katzen giftig','harmlos: '+o.bes);
// 6) bad input
r=await post('/api/angaben',{la:'<script>'});ok(r.status===400,'bad input 400');
r=await post('/api/angaben',{la:'Abies alba'},{origin:'https://evil.example'});ok(r.status===403,'fremde origin 403');
// 7) photo vote
const img=i=>'https://upload.wikimedia.org/a'+i+'.jpg';
const ans={};modelOut={'@cf/meta/llama-4-scout-17b-16e-instruct':inp=>{const u=JSON.stringify(inp).length;return {response:ans.S.shift()}},'@cf/meta/llama-3.2-11b-vision-instruct':inp=>({response:ans.F.shift()})};
// photo0 sure blatt: fast says LEAF -> blatt w/o strong
// photo1 sure bluete: strong says OTHER, fast says FLOWER -> bluete
// photo2 not sure pflanze: strong says LEAF, fast says PLANT -> pflanze (0.5+1 > 1.2)
// photo3 sure pflanze: strong says "Not PLANT, it is LEAF" -> earliest word: PLANT? 
ans.F=['LEAF','FLOWER','PLANT'];ans.S=['OTHER','LEAF','LEAF, not a plant'];
// order of calls with Promise.all of 5 can interleave; use single photos sequentially instead
async function one(u,k,z){const r=await post('/api/fotos-pruefen',{la:'Abies alba',typ:'Nadelgehölz',u:[u],k:[k],z:[z]});return (await r.json()).k[0]}
ans.F=['LEAF'];ans.S=[];ok(await one(img(0),'blatt',1)==='blatt','sicher Blatt + schnelles Modell');
ans.F=['FLOWER'];ans.S=['OTHER'];ok(await one(img(1),'bluete',1)==='bluete','Mehrheit Quelle+schnell');
ans.F=['PLANT'];ans.S=['LEAF'];ok(await one(img(2),'pflanze',0)==='pflanze','unsicher Quelle 0.5 + schnell');
ans.F=['OTHER'];ans.S=['LEAF'];ok(await one(img(3),'pflanze',1)==='blatt','drei verschieden -> starkes Modell');
ans.F=[];ans.S=['LEAF, not PLANT'];ok(await one(img(4),'blatt',0)==='blatt','erstes Wort zählt');
ans.F=['LEAF'];ans.S=['FLOWER'];ok(await one(img(5),'blatt',1)==='blatt','sicher Blatt: schnelles Modell stimmt zu -> blatt');
ans.F=['FLOWER'];ans.S=['FLOWER'];ok(await one(img(6),'blatt',1)==='bluete','beide KI einig gegen Quelle');
console.log(fails?'FAILS '+fails:'ALL OK');
