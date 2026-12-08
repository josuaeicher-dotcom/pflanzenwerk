import fs from 'fs';
const src=fs.readFileSync('/home/claude/work/quelle2.html','utf8');
const grab=re=>src.match(re)[0];
const code=[grab(/const COL=\{.*?\};/s),grab(/const TYPEN=\[[^\]]*\];/),grab(/const FLOR_T=\[[^\]]*\];/),grab(/const VERW=\[[^\]]*\];/),grab(/\/\*AI-SHARED\*\/[\s\S]*?\/\*\/AI-SHARED\*\//)].join('\n')+'\nreturn {aiNorm,aiBase,aiHit,AI_DATA};';
const {aiNorm,aiBase}=new Function(code)();
const J=JSON.parse(src.match(/const BASE=(\[.*?\]);\n/s)[1]);
const N=JSON.parse(fs.readFileSync('/home/claude/https-nuria-willi-pflanzenwerk/werkzeug/nuria_base.json','utf8'));
const diff={};let n=0,nul=0;const ex={};
for(const p of J.concat(N)){n++;const o=aiNorm(p,p.la,null);if(!o){nul++;console.log('NULL',p.la);continue}
  for(const k of ['de','syn','fam','typ','tags','hoehe','farben','bluete','laub','st','boden','verw','bes']){
    const a=JSON.stringify(p[k]),b=JSON.stringify(o[k]);if(a!==b){diff[k]=(diff[k]||0)+1;(ex[k]=ex[k]||[]).push(p.la+': '+a.slice(0,90)+' => '+b.slice(0,90))}}}
console.log(n,'Pflanzen, null:',nul,diff);
for(const k in ex)console.log(k,'\n  '+ex[k].slice(0,6).join('\n  '));
console.log(['Tulipa Gruppen','Acer palmatum \'Dissectum\'','Pelargonium × hortorum','Beta vulgaris subsp. vulgaris','Rosa Gruppen','Hylotelephium \'Herbstfreude\'','Lycopersicon esculentum var. esculentum'].map(aiBase));
for(const p of J.concat(N)){const o=aiNorm(p,p.la,null);if(o&&o.bes!==p.bes)console.log('\n'+p.la+'\n A '+p.bes+'\n B '+o.bes)}
