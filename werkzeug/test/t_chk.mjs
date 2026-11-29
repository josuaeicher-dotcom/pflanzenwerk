import { ladeWorker } from './lade_worker.mjs';
const W = (await ladeWorker()).default;
globalThis.caches={default:{match:async()=>null,put:async()=>{}}};
let gbif={'Taxus baccata':{matchType:'EXACT',kingdom:'Plantae',family:'Taxaceae',status:'ACCEPTED',rank:'SPECIES',species:'Taxus baccata'}};
globalThis.fetch=async(u)=>{u=String(u.url||u);if(u.startsWith('https://api.gbif.org/v1/species/match')){const n=decodeURIComponent(u.split('name=')[1]);return Response.json(gbif[n]||{matchType:'NONE'})}throw new Error('unexpected '+u)};
let out={},prompts=[];
const env={ASSETS:{fetch:async()=>new Response('asset')},AI:{run:async(m,inp)=>{prompts.push([m,inp]);const f=out[m];if(f instanceof Error)throw f;return f}}};
const post=(b,h={})=>W.fetch(new Request('https://x.workers.dev/api/pruefen',{method:'POST',headers:{'content-type':'application/json',...h},body:JSON.stringify(b)}),env,{waitUntil(){}});
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok',m)};
const steck={de:'Eibe',fam:'Taxaceae (Eibengewächse)',typ:'Nadelgehölz',bluete:[3,4],farben:['gelb'],st:'SHA',bes:'Giftig (alle Teile ausser Samenmantel)'};
// 1) falsch mit Vorschlag Blütezeit (als Monatsnamen) -> normalisiert
out={'@cf/openai/gpt-oss-120b':{output_text:'{"urteil":"falsch","vorschlag":["Februar","April"],"grund":"Die Eibe blüht von Februar bis April. Das ß wird ersetzt."}'}};
let r=await post({la:'Taxus baccata',feld:'bluete',hinweis:'blüht früher',steck});let o=await r.json();console.log(JSON.stringify(o));
ok(r.status===200&&o.urteil==='falsch'&&JSON.stringify(o.vorschlag)==='[2,4]'&&o.has===true&&!o.grund.includes('ß'),'Blütezeit-Vorschlag normalisiert');
ok(prompts[0][1].reasoning&&prompts[0][1].reasoning.effort==='high','gpt-oss mit gründlichem Nachdenken');
ok(prompts[0][1].input.includes('Taxaceae')&&prompts[0][1].input.includes('blüht früher'),'Prompt mit GBIF-Familie und Hinweis');
// 2) stimmt
prompts=[];out={'@cf/openai/gpt-oss-120b':{output_text:'{"urteil":"stimmt","vorschlag":null,"grund":"Passt."}'}};
o=await (await post({la:'Taxus baccata',feld:'st',steck})).json();ok(o.urteil==='stimmt'&&o.vorschlag===null&&!o.has,'stimmt ohne Vorschlag');
// 3) ungültiger Typ-Vorschlag -> has false, urteil bleibt falsch
out={'@cf/openai/gpt-oss-120b':{output_text:'{"urteil":"falsch","vorschlag":"Riesenbaum","grund":"x"}'}};
o=await (await post({la:'Taxus baccata',feld:'typ',steck})).json();ok(o.urteil==='falsch'&&!o.has,'ungültiger Vorschlag wird verworfen');
// 4) gültiger Typ
out={'@cf/openai/gpt-oss-120b':{output_text:'{"urteil":"falsch","vorschlag":"Strauch","grund":"x"}'}};
o=await (await post({la:'Taxus baccata',feld:'typ',steck})).json();ok(o.has&&o.vorschlag==='Strauch','gültiger Typ');
// 5) Farben
out={'@cf/openai/gpt-oss-120b':{output_text:'{"urteil":"falsch","vorschlag":["Gelb","grün"],"grund":"x"}'}};
o=await (await post({la:'Taxus baccata',feld:'farben',steck})).json();console.log(JSON.stringify(o.vorschlag));ok(o.has&&o.vorschlag.includes('gelb'),'Farben normalisiert');
// 6) gpt-oss fällt aus -> llama
out={'@cf/openai/gpt-oss-120b':new Error('boom'),'@cf/meta/llama-3.3-70b-instruct-fp8-fast':{response:'{"urteil":"unsicher","grund":"weiss nicht"}'}};
o=await (await post({la:'Taxus baccata',feld:'boden',steck})).json();ok(o.urteil==='unsicher','Ersatzmodell');
// 7) Limit -> 429
out={'@cf/openai/gpt-oss-120b':new Error('daily neuron limit'),'@cf/meta/llama-3.3-70b-instruct-fp8-fast':new Error('neuron limit')};
r=await post({la:'Taxus baccata',feld:'boden',steck});ok(r.status===429,'Tageslimit 429');
// 8) ungültige Eingaben
r=await post({la:'<script>',feld:'boden'});ok(r.status===400,'böser Name 400');
r=await post({la:'Taxus baccata',feld:'__proto__'});ok(r.status===400,'unbekanntes Feld 400');
r=await post({la:'Taxus baccata',feld:'merk'});ok(r.status===400,'Merkhilfe nicht prüfbar');
// 9) fremde Seite -> 403
r=await post({la:'Taxus baccata',feld:'boden',steck},{origin:'https://evil.example'});ok(r.status===403,'fremde Seite 403');
console.log(fails?'FEHLER '+fails:'ALLE OK');
