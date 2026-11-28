import fs from 'fs';
const s=fs.readFileSync('/home/claude/work/quelle2.html','utf8'),o=fs.readFileSync('/home/claude/work/quelle.html','utf8');
const mk=src=>new Function(src.match(/const WK_BAD=.*?\n/)[0]+src.match(/const WK_KW=\{[\s\S]*?\};\n/)[0]+src.match(/const wkKindOf=.*?\n/)[0]+(src.includes('const wkQ=')?src.match(/const wkWord=t=>\{.*?\};/)[0]:src.match(/const wkWord=.*?\n/)[0])+'return {WK_BAD,wkKindOf,wkWord}')();
const N=mk(s),A=mk(o);
const T=[['File:Fagus sylvatica Buchenblätter Herbst.jpg',false],['File:Rotbuche Buch Wald.jpg',false],['File:Acer platanoides maple leaves.jpg',false],['File:Beech leaves in spring.jpg',false],
['File:Budapest park Ginkgo tree.jpg',false],['File:Taxus baccata red berries.jpg',true],['File:Abies alba mature cones.jpg',true],['File:Abies alba Zapfen.jpg',true],['File:Herbarium sheet Abies.jpg',true],['File:Tilia bark detail.jpg',true],
['File:Rosa canina hips fruit.jpg',true],['File:Tulipa bulbs for sale.jpg',true],['File:Quercus robur galls.jpg',true],['File:Malus flower buds.jpg',true],['File:Hosta leaves texture.jpg',false],['File:Bee on Lavandula.jpg',true],['File:Abies alba Briefmarke.jpg',true]];
let f=0;for(const [t,bad] of T){const n=N.WK_BAD.test(t),a=A.WK_BAD.test(t);if(n!==bad){f++;console.log('FAIL',t,'neu',n)}else console.log('ok',t,'neu',n,'alt',a)}
const K=[['Abies alba (male cones)','bluete'],['Corylus avellana catkins','bluete'],['Betula pendula twigs','blatt'],['Acer autumn colours','blatt'],['Fagus sylvatica hedge','pflanze'],['Sambucus umbels','bluete'],['Taxus baccata habit','pflanze']];
for(const [t,k] of K){const n=N.wkKindOf(t);if(n!==k){f++;console.log('FAIL kind',t,n)}else console.log('ok kind',t,n,'alt',A.wkKindOf(t))}
const Wd=[['LEAF, not PLANT','blatt'],['Plant','pflanze'],['FLOWER.','bluete'],['other','x'],['Blüte','bluete'],['The photo shows LEAVES','blatt'],['',null]];
for(const [t,k] of Wd){const n=N.wkWord(t);if(n!==k){f++;console.log('FAIL word',t,n)}else console.log('ok word',JSON.stringify(t),n,'alt',A.wkWord(t))}
console.log(f?'FAILS '+f:'ALL OK');
