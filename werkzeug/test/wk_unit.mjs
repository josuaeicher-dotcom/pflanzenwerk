import fs from 'fs';
// Test der Foto-Erkennung (falsche Bilder aussortieren, Blatt/Blüte/Pflanze erkennen) in der Seite, die online ist.
const s=fs.readFileSync(new URL('../../index.html',import.meta.url),'utf8');
const mk=src=>new Function(src.match(/const WK_BAD=.*?\n/)[0]+src.match(/const WK_KW=\{[\s\S]*?\};\n/)[0]+src.match(/const wkKindOf=.*?\n/)[0]+(src.includes('const wkQ=')?src.match(/const wkWord=t=>\{.*?\};/)[0]:src.match(/const wkWord=.*?\n/)[0])+'return {WK_BAD,wkKindOf,wkWord}')();
const N=mk(s);
const T=[['File:Fagus sylvatica Buchenblätter Herbst.jpg',false],['File:Rotbuche im Wald.jpg',false],['File:Buchenwald Rotbuche.jpg',false],['File:Pflanzenkunde Buch Seite 12.jpg',true],['File:Acer platanoides maple leaves.jpg',false],['File:Beech leaves in spring.jpg',false],
['File:Budapest park Ginkgo tree.jpg',false],['File:Taxus baccata red berries.jpg',true],['File:Abies alba mature cones.jpg',true],['File:Abies alba Zapfen.jpg',true],['File:Herbarium sheet Abies.jpg',true],['File:Tilia bark detail.jpg',true],
['File:Rosa canina hips fruit.jpg',true],['File:Tulipa bulbs for sale.jpg',true],['File:Quercus robur galls.jpg',true],['File:Malus flower buds.jpg',true],['File:Hosta leaves texture.jpg',false],['File:Bee on Lavandula.jpg',true],['File:Abies alba Briefmarke.jpg',true]];
let f=0;for(const [t,bad] of T){const n=N.WK_BAD.test(t);if(n!==bad){f++;console.log('FAIL',t,'neu',n)}else console.log('ok',t,n)}
const K=[['Abies alba (male cones)','bluete'],['Corylus avellana catkins','bluete'],['Betula pendula twigs','blatt'],['Acer autumn colours','blatt'],['Fagus sylvatica hedge','pflanze'],['Sambucus umbels','bluete'],['Taxus baccata habit','pflanze']];
for(const [t,k] of K){const n=N.wkKindOf(t);if(n!==k){f++;console.log('FAIL kind',t,n)}else console.log('ok kind',t,n)}
const Wd=[['LEAF, not PLANT','blatt'],['Plant','pflanze'],['FLOWER.','bluete'],['other','x'],['Blüte','bluete'],['The photo shows LEAVES','blatt'],['',null]];
for(const [t,k] of Wd){const n=N.wkWord(t);if(n!==k){f++;console.log('FAIL word',t,n)}else console.log('ok word',JSON.stringify(t),n)}
console.log(f?f+' FEHLER':'ALLE OK');process.exit(f?1:0);
