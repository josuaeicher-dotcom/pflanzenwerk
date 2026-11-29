import W from './w.mjs';
const store=new Map();globalThis.caches={default:{match:async r=>store.has(r.url)?new Response(store.get(r.url)):null,put:async(r,v)=>{store.set(r.url,await v.text())}}};
globalThis.fetch=async(u)=>{u=String(u.url||u);if(/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(u))return new Response(new Uint8Array([1,2,3]),{headers:{'content-type':'image/jpeg'}});throw new Error('unexpected '+u)};
let A={},calls=[];
const env={ASSETS:{fetch:async()=>new Response('a')},AI:{run:async(m,inp)=>{calls.push(m.split('/').pop());const f=A[m.split('/').pop()];if(f instanceof Error)throw f;return typeof f==='function'?f(inp):f}}};
const clef=(choice,conf,q=3)=>({answers:{organ:{choice,confidence:conf},quality:{score:q}}});
const post=b=>W.fetch(new Request('https://x.workers.dev/api/fotos-pruefen',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}),env,{waitUntil(){}});
let n=0;const img=()=>'https://thumb.wikimedia.org/p'+(n++)+'.jpg';
const one=async()=>{calls=[];const r=await post({la:'Acer campestre',typ:'Baum',u:[img()],k:['blatt'],z:[1]});return await r.json()};
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}else console.log('ok',m)};
A={clef:clef('blatt',0.9,3.2)};let j=await one();ok(j.k[0]==='blatt'&&j.q[0]===3.2&&calls.join()==='clef','Clef sicher: nur Clef, Note zurück');
A={clef:clef('anderes',0.8)};j=await one();ok(j.k[0]==='x','anderes -> x');
A={clef:clef('pflanze',0.2),'llama-4-scout-17b-16e-instruct':{response:'PLANT'}};j=await one();ok(j.k[0]==='pflanze'&&calls.join()==='clef,llama-4-scout-17b-16e-instruct','unsicher, Scout einig');
A={clef:clef('pflanze',0.2),'llama-4-scout-17b-16e-instruct':{response:'LEAF'},'qwen3.8-27b':{choices:[{message:{content:'\n\nLEAF'}}]}};j=await one();ok(j.k[0]==='blatt'&&calls.length===3,'unsicher, Scout+Qwen gegen Clef -> Mehrheit Blatt');
A={clef:clef('pflanze',0.2),'llama-4-scout-17b-16e-instruct':{response:'LEAF'},'qwen3.8-27b':{choices:[{message:{content:'FLOWER'}}]}};j=await one();ok(j.k[0]==='pflanze','drei verschieden -> Clef');
A={clef:clef('bluete',0.25),'llama-4-scout-17b-16e-instruct':new Error('boom')};j=await one();ok(j.k[0]==='bluete','Scout fällt aus -> Clef');
// Speicher: gleiches Foto zweimal
A={clef:clef('blatt',0.95,2.5)};calls=[];const u='https://thumb.wikimedia.org/same.jpg';await post({la:'Acer campestre',u:[u]});calls=[];j=await (await post({la:'Acer campestre',u:[u]})).json();ok(j.k[0]==='blatt'&&j.q[0]===2.5&&!calls.length&&j.hit===1,'zweites Mal aus dem Speicher mit Note');
A={clef:new Error('daily neuron limit')};let r=await post({la:'Acer campestre',u:[img()]});ok(r.status===429,'Tageslimit 429');
r=await post({la:'Acer campestre',u:['https://evil.example/a.jpg']});j=await r.json();ok(j.k[0]===null,'fremde Bildquelle nicht geprüft');
// Karteikarten-Wahl mit Clef-Note
A={clef:inp=>({answers:{fit:{score:inp.images[0]?({a:1.2,b:3.6,c:2.1}[calls.length%3===1?'a':calls.length%3===2?'b':'c']):0}}})};
calls=[];j=await (await W.fetch(new Request('https://x.workers.dev/api/fotos-waehlen',{method:'POST',body:JSON.stringify({la:'Acer campestre',items:[{k:'blatt',u:['https://thumb.wikimedia.org/w1.jpg','https://thumb.wikimedia.org/w2.jpg','https://thumb.wikimedia.org/w3.jpg']}]})}),env,{waitUntil(){}})).json();
ok(Array.isArray(j.b)&&j.b.length===1&&calls.every(c=>c==='clef'),'Karteikarten-Wahl mit Clef '+JSON.stringify(j.b)+' '+JSON.stringify(j.s));
console.log(fails?'FEHLER '+fails:'ALLE OK');
