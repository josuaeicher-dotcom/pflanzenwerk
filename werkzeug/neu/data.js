/* ---- Namen erklärt (Teil der Merkhilfe): Bedeutung der Art-Namen; nur Gesichertes ---- */
const EP=__EP__;
/* ---- Familien-Steckbriefe: typische Merkmale jeder Familie ---- */
const FAMI=__FAM__;
/* ---- Neophyten der Schweiz: v = FrSV Anhang 2.1 (Umgang verboten), k = FrSV Anhang 2.2 (seit 1.9.2024 Verkaufsverbot),
   i = Liste der invasiven bzw. potenziell invasiven Neophyten (BAFU/Info Flora). «Gattung *» gilt für die ganze Gattung. ---- */
const NEO=__NEO__;
const NEO_L={v:["verboten","Verbotener invasiver Neophyt (Freisetzungsverordnung, Anhang 2.1): Jeder Umgang in der Umwelt ist verboten, z. B. pflanzen, verkaufen oder verschenken. Erlaubt ist nur die Bekämpfung."],
  k:["Verkaufsverbot","Invasiver Neophyt: Seit dem 1. September 2024 in der Schweiz verboten zu verkaufen, abzugeben oder einzuführen (Freisetzungsverordnung, Anhang 2.2). Pflanzen, die schon vorher im Garten waren, dürfen bleiben."],
  i:["invasiv","Steht auf der Schweizer Liste der invasiven bzw. potenziell invasiven Neophyten (BAFU, Info Flora). Nicht verboten, aber nicht in die Natur gelangen lassen."]};
const NEO_M=new Map();
function neoOf(p){
  const la=String(p&&p.la||"");if(NEO_M.has(la))return NEO_M.get(la);
  const w=la.replace(/\s*['‘’"].*$/,"").replace(/×/g," ").split(/\s+/).filter(x=>x&&!/^(x|var\.|subsp\.|ssp\.|f\.|agg\.|aggr\.)$/i.test(x)).map(x=>x.toLowerCase());
  let r=null;
  if(w.length)for(const c of ["v","k","i"]){for(const pat of NEO[c]){const [g,s]=pat.toLowerCase().split(" ");
    if(w[0]===g&&(s==="*"||w[1]===s)){if(g==="solidago"&&w[1]==="virgaurea")continue;r={c,pat};break}}if(r)break}
  NEO_M.set(la,r);return r}
function nameHelp(p){
  const la=String(p&&p.la||""),out=[],seen=new Set();
  const core=la.replace(/['‘’"][^'‘’"]*['‘’"]/g," ").replace(/\([^)]*\)/g," ");
  for(const x0 of core.split(/\s+/).slice(1)){const x=x0.replace(/^×/,"").replace(/[,.;]$/,"");
    if(!/^[a-z][a-z-]+$/.test(x)||seen.has(x))continue;seen.add(x);if(EP[x])out.push([x,EP[x]])}
  if(/×|\sx\s/.test(core))out.push(["×","Kreuzung (Hybride)"]);
  if(/['‘’"]/.test(la))out.push(["'…'","Sorte (gezüchtet)"]);
  return out}
const nameHelpTxt=p=>nameHelp(p).map(([a,b])=>a+" = "+b).join(" · ");
