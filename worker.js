import { DurableObject } from "cloudflare:workers";
const TYPEN=["Nadelgehölz","Baum","Strauch","Kletterpflanze","Staude","Gras/Farn","Zwiebel/Knolle","Kraut/Gemüse","Beet-/Balkonpflanze","Kübelpflanze","Zimmerpflanze","Sukkulente","Wasserpflanze","Wildpflanze"];
const FLOR_T=["Frühlingsflor","Sommerflor","Herbstflor"];
const VERW=["Heckenpflanze","Bodendecker","Steingarten","Teich-/Uferpflanze","Grabbepflanzung","Gewürzpflanze","Heilpflanze","Schnittblume","Bienenweide","Vogelgehölz","Duftpflanze"];
const COL={weiss:["#f7f7f2","weiss"],gelb:["#f1cb3c","gelb"],orange:["#ee8a2b","orange"],rosa:["#ec9fb9","rosa"],rot:["#c8352f","rot"],violett:["#7a5aae","violett"],blau:["#4f78cc","blau"],gruen:["#7fa86a","grün"],braun:["#8b6446","braun"]};
/*AI-SHARED*/
/* «Angaben automatisch ausfüllen»: gleicher Code in der Seite (Claude-Version) und im Cloudflare-Dienst (worker.js).
   1) GBIF prüft den Namen (gibt es die Pflanze? Familie? heute gültiger Name?)  2) KI füllt aus  3) aiNorm prüft und säubert streng:
   nur erlaubte Werte, gleiche Schreibweise wie die Listen, Unsicheres («?», «unbekannt») fällt weg, Giftigkeit nach BfR-Liste. */
const AI_DATA={"fam":{"Pinaceae":"Kieferngewächse","Asteraceae":"Korbblütler","Amaryllidaceae":"Amaryllisgewächse","Amaranthaceae":"Fuchsschwanzgewächse","Plantaginaceae":"Wegerichgewächse","Begoniaceae":"Schiefblattgewächse","Betulaceae":"Birkengewächse","Ericaceae":"Heidekrautgewächse","Ranunculaceae":"Hahnenfussgewächse","Euphorbiaceae":"Wolfsmilchgewächse","Fagaceae":"Buchengewächse","Onagraceae":"Nachtkerzengewächse","Crassulaceae":"Dickblattgewächse","Balsaminaceae":"Balsaminengewächse","Verbenaceae":"Eisenkrautgewächse","Apiaceae":"Doldenblütler","Lamiaceae":"Lippenblütler","Geraniaceae":"Storchschnabelgewächse","Urticaceae":"Brennnesselgewächse","Rutaceae":"Rautengewächse","Rosaceae":"Rosengewächse","Apocynaceae":"Hundsgiftgewächse","Primulaceae":"Primelgewächse","Cactaceae":"Kakteengewächse","Violaceae":"Veilchengewächse","Sapindaceae":"Seifenbaumgewächse","Aquifoliaceae":"Stechpalmengewächse","Adoxaceae":"Moschuskrautgewächse","Araceae":"Aronstabgewächse","Moraceae":"Maulbeergewächse","Araliaceae":"Araliengewächse","Poaceae":"Süssgräser","Dennstaedtiaceae":"Adlerfarngewächse","Nephrolepidaceae":"Schwertfarngewächse","Polypodiaceae":"Tüpfelfarngewächse","Liliaceae":"Liliengewächse","Musaceae":"Bananengewächse","Oleaceae":"Ölbaumgewächse","Saxifragaceae":"Steinbrechgewächse","Cupressaceae":"Zypressengewächse","Polygonaceae":"Knöterichgewächse","Asparagaceae":"Spargelgewächse","Iridaceae":"Schwertliliengewächse","Berberidaceae":"Berberitzengewächse","Hamamelidaceae":"Zaubernussgewächse","Cornaceae":"Hartriegelgewächse","Caprifoliaceae":"Geissblattgewächse","Malvaceae":"Malvengewächse","Gesneriaceae":"Gesneriengewächse","Lythraceae":"Weiderichgewächse","Oxalidaceae":"Sauerkleegewächse","Acanthaceae":"Akanthusgewächse","Colchicaceae":"Zeitlosengewächse","Polemoniaceae":"Sperrkrautgewächse","Marantaceae":"Pfeilwurzgewächse","Asphodelaceae":"Affodillgewächse","Brassicaceae":"Kreuzblütler","Scrophulariaceae":"Braunwurzgewächse","Convolvulaceae":"Windengewächse","Cannabaceae":"Hanfgewächse","Zingiberaceae":"Ingwergewächse","Cleomaceae":"Spinnenblumengewächse","Caryophyllaceae":"Nelkengewächse","Montiaceae":"Quellkrautgewächse","Solanaceae":"Nachtschattengewächse","Portulacaceae":"Portulakgewächse","Boraginaceae":"Raublattgewächse","Aizoaceae":"Eiskrautgewächse","Nyctaginaceae":"Wunderblumengewächse","Ginkgoaceae":"Ginkgogewächse","Hydrangeaceae":"Hortensiengewächse","Myrtaceae":"Myrtengewächse","Lauraceae":"Lorbeergewächse","Arecaceae":"Palmengewächse","Campanulaceae":"Glockenblumengewächse","Plumbaginaceae":"Bleiwurzgewächse","Papaveraceae":"Mohngewächse","Paeoniaceae":"Pfingstrosengewächse","Orchidaceae":"Orchideengewächse","Cannaceae":"Blumenrohrgewächse","Buxaceae":"Buchsbaumgewächse","Fabaceae":"Hülsenfrüchtler","Magnoliaceae":"Magnoliengewächse","Vitaceae":"Weinrebengewächse","Taxaceae":"Eibengewächse","Aspleniaceae":"Streifenfarngewächse","Athyriaceae":"Frauenfarngewächse","Cyperaceae":"Sauergräser","Dryopteridaceae":"Wurmfarngewächse","Gentianaceae":"Enziangewächse","Hypericaceae":"Johanniskrautgewächse","Nymphaeaceae":"Seerosengewächse","Anacardiaceae":"Sumachgewächse","Celastraceae":"Spindelbaumgewächse","Platanaceae":"Platanengewächse","Grossulariaceae":"Stachelbeergewächse","Salicaceae":"Weidengewächse","Pteridaceae":"Saumfarngewächse","Bromeliaceae":"Ananasgewächse","Alstroemeriaceae":"Inkaliliengewächse","Araucariaceae":"Araukariengewächse","Rubiaceae":"Rötegewächse","Passifloraceae":"Passionsblumengewächse","Piperaceae":"Pfeffergewächse","Selaginellaceae":"Moosfarngewächse","Commelinaceae":"Commelinagewächse","Theaceae":"Teestrauchgewächse","Cycadaceae":"Palmfarngewächse","Pittosporaceae":"Klebsamengewächse","Strelitziaceae":"Strelitziengewächse","Acoraceae":"Kalmusgewächse","Goodeniaceae":"Goodeniengewächse","Tropaeolaceae":"Kapuzinerkressengewächse","Cucurbitaceae":"Kürbisgewächse","Juglandaceae":"Walnussgewächse","Ulmaceae":"Ulmengewächse","Elaeagnaceae":"Ölweidengewächse","Rhamnaceae":"Kreuzdorngewächse","Thymelaeaceae":"Seidelbastgewächse","Equisetaceae":"Schachtelhalmgewächse","Osmundaceae":"Königsfarngewächse","Blechnaceae":"Rippenfarngewächse","Onocleaceae":"Straussenfarngewächse","Typhaceae":"Rohrkolbengewächse","Juncaceae":"Binsengewächse","Alismataceae":"Froschlöffelgewächse","Menyanthaceae":"Fieberkleegewächse","Pontederiaceae":"Wasserhyazinthengewächse","Nelumbonaceae":"Lotosgewächse","Orobanchaceae":"Sommerwurzgewächse","Polygalaceae":"Kreuzblumengewächse","Resedaceae":"Resedagewächse","Linaceae":"Leingewächse","Sciadopityaceae":"Schirmtannengewächse","Podocarpaceae":"Steineibengewächse","Calycanthaceae":"Gewürzstrauchgewächse","Altingiaceae":"Amberbaumgewächse","Cercidiphyllaceae":"Kuchenbaumgewächse","Paulowniaceae":"Blauglockenbaumgewächse","Bignoniaceae":"Trompetenbaumgewächse","Garryaceae":"Becherkätzchengewächse","Simaroubaceae":"Bittereschengewächse","Elaeocarpaceae":"Ölfruchtgewächse","Melanthiaceae":"Germergewächse","Smilacaceae":"Stechwindengewächse","Hydrocharitaceae":"Froschbissgewächse","Haloragaceae":"Seebeerengewächse","Ceratophyllaceae":"Hornblattgewächse","Lentibulariaceae":"Wasserschlauchgewächse","Droseraceae":"Sonnentaugewächse","Sarraceniaceae":"Schlauchpflanzengewächse","Nepenthaceae":"Kannenpflanzengewächse","Viburnaceae":"Moschuskrautgewächse","Proteaceae":"Silberbaumgewächse","Cistaceae":"Zistrosengewächse","Tamaricaceae":"Tamariskengewächse"},"gift":[["Aconitum","alle Teile",3],["Arum maculatum","alle Teile",2],["Asclepias","Milchsaft, Wurzel",2],["Atropa belladonna","alle Teile",3],["Brugmansia","alle Teile",3],["Bryonia","Rhizom, Wurzel, Früchte",2],["Chelidonium majus","alle Teile",2],["Cicuta virosa","Blätter, Wurzel",3],["Colchicum autumnale","alle Teile",3],["Conium maculatum","alle Teile",3],["Convallaria majalis","Blüten, Samen, Blätter",2],["Cucurbita pepo","Früchte (Zierkürbis, bitter)",2],["Daphne","alle Teile",3],["Datura","alle Teile",3],["Delphinium","alle Teile",2],["Dictamnus albus","Blätter",2],["Digitalis","alle Teile",2],["Euphorbia myrsinites","Milchsaft",2],["Euphorbia lathyris","Milchsaft",2],["Euphorbia fulgens","Milchsaft",2],["Euphorbia milii","Milchsaft",2],["Euphorbia trigona","Milchsaft",2],["Euphorbia leuconeura","Milchsaft",2],["Euphorbia cyparissias","Milchsaft",2],["Fritillaria imperialis","Zwiebel",2],["Gloriosa superba","alle Teile",3],["Helleborus","alle Teile",2],["Heracleum mantegazzianum","alle Teile (phototoxisch)",2],["Heracleum sphondylium","alle Teile (phototoxisch)",2],["Hyoscyamus niger","alle Teile",3],["Ipomoea","alle Teile ausser Wurzel",2],["Juniperus sabina","alle Teile",2],["Laburnum","alle Teile",2],["Mandragora officinarum","Wurzel",2],["Narcissus","Blätter, Zwiebeln",2],["Nerium oleander","alle Teile",2],["Papaver somniferum","Milchsaft, Kapseln, Blätter",2],["Parthenocissus quinquefolia","Früchte",2],["Parthenocissus tricuspidata","Früchte",2],["Phaseolus vulgaris","rohe Samen, Hülsen",2],["Phaseolus coccineus","rohe Samen, Hülsen",2],["Phytolacca americana","alle Teile",2],["Rhododendron","Blätter, Blüten, Nektar",2],["Toxicodendron","Milchsaft, Blätter, Früchte",2],["Rhus toxicodendron","Milchsaft",2],["Ricinus communis","Samen",3],["Robinia pseudoacacia","Samen (auch Rinde)",2],["Ruta graveolens","Blätter, Wurzeln",2],["Sambucus nigra","rohe Früchte, Blätter",2],["Taxus","alle Teile ausser rotem Samenmantel",3],["Thuja","alle Teile",2],["Veratrum album","alle Teile",3],["Wisteria","Samen, Hülsen",2],["Dieffenbachia","alle Teile",2],["Hedera helix","Beeren, Blätter",2],["Genista tinctoria","Samen",2],["Frangula alnus","Früchte, Rinde, Blätter",2],["Ranunculus sceleratus","alle Teile",2],["Lactuca virosa","Milchsaft",2],["Andromeda polifolia","Blüten, Blätter",2],["Solanum tuberosum","Beeren, Keime, grüne Knollen",2],["Prunus laurocerasus","Blätter, Samen",2],["Solanum pseudocapsicum","Beeren",2],["Drimia maritima","Zwiebel",2],["Solanum dulcamara","Beeren",2],["Solanum nigrum","unreife Beeren",2],["Euonymus europaeus","Samen, Blätter, Rinde",2],["Ilex aquifolium","Blätter, Früchte",2],["Nicotiana","ganze Pflanze",3]],"ok":["Abutilon","Acaena","Achimenes","Adiantum","Aeonium","Aeschynanthus","Alchemilla","Alternanthera ficoidea","Althaea","Alyssum","Aphelandra","Araucaria","Argyroderma","Asplenium","Bougainvillea","Butia capitata","Calathea","Calceolaria","Calendula officinalis","Callisia","Callistemon","Camellia","Campanula","Celosia","Chamaedorea","Chamaerops","Chlorophytum","Dypsis lutescens","Chrysalidocarpus lutescens","Ctenanthe","Cocos nucifera","Plectranthus scutellarioides","Coleus","Corylus","Dianthus","Echeveria","Echinacea","Elaeis guineensis","Brahea","Euterpe","Exacum affine","Fragaria","Freesia","Gardenia","Geranium","Gerbera","Sinningia","Hamamelis","Hebe","Hemerocallis","Hibiscus","Howea","Hypoestes","Impatiens","Iresine","Ixora","Kerria japonica","Kniphofia","Lamium","Latania","Leptospermum","Licuala","Limonium","Eustoma","Livistona","Malva","Hyophorbe","Maranta","Medinilla","Melissa","Crocosmia","Musa","Dypsis decaryi","Nephrolepis","Nertera granadensis","Onobrychis","Passiflora incarnata","Pelargonium","Petunia","Phalaenopsis","Phlox","Phoenix","Pilea cadierei","Platycerium","Plectranthus","Potentilla","Rhapis","Rhopalostylis","Rosa","Rosmarinus officinalis","Salvia rosmarinus","Roystonea regia","Sabal","Saintpaulia","Streptocarpus","Salvia","Saxifraga","Schlumbergera","Sempervivum","Spiraea","Strobilanthes","Stromanthe","Tamarix","Tibouchina","Tolmiea menziesii","Trachycarpus fortunei","Tradescantia","Tropaeolum","Typha","Veronica","Wallichia densiflora","Washingtonia"],"giftNot":["Ipomoea batatas","Cucurbita pepo"]};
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
const WK_VQ=la=>`Look at this photo. It should show the plant "${la}". Decide what the photo MAINLY shows: the main subject that is in focus and fills most of the picture. Reply with exactly one word:
PLANT = the whole plant or most of it, seen from some distance: a whole tree with crown and trunk, a whole shrub, a whole clump or rosette, a plant in a bed, a pot or in nature. A close-up of a single branch or twig is NOT PLANT.
LEAF = close-up of leaves, needles or fronds, or a leafy twig or branch, where open flowers are not the main subject. Young shoots and autumn leaves count as LEAF.
FLOWER = close-up of one or more open flowers or flower heads, flower clusters, catkins, grass plumes or conifer flowers (pollen cones or young female cones in bloom). Some leaves may be visible around them.
OTHER = mainly fruit, berries, seeds, seed heads, mature cones, bark, trunk, roots, bulbs, only closed buds, a drawing, a herbarium sheet, text, a map, people, animals, a garden or landscape where this plant is not the main subject, a very blurry or dark photo, or no plant at all.
One word only.`;
const WK_TN={"Nadelgehölz":"Note: this is a conifer. A branch with needles is LEAF. Small pollen cones or young female cones in bloom are FLOWER. Mature woody cones are OTHER.","Baum":"Note: this is a tree. PLANT means you see most of the tree (crown and trunk). A single branch with leaves is LEAF, a branch with open flowers is FLOWER.","Strauch":"Note: this is a shrub. PLANT means you see most of the shrub. A single twig is LEAF or FLOWER.","Kletterpflanze":"Note: this is a climbing plant. PLANT means a large part of the plant on a wall, fence or support.","Gras/Farn":"Note: this is a grass or a fern. Grass flower spikes or plumes are FLOWER. A fern frond is LEAF; ferns have no flowers. A whole clump is PLANT.","Zwiebel/Knolle":"Note: this is a bulb or tuber plant. A bare bulb or tuber is OTHER.","Sukkulente":"Note: this is a succulent or cactus. A whole rosette, cactus body or plant in a pot is PLANT; a close-up of single leaves or of the surface is LEAF.","Wasserpflanze":"Note: this is an aquatic plant. Plants floating or growing in water, seen as a group, are PLANT.","Zimmerpflanze":"Note: this is a houseplant. A whole plant in a pot is PLANT.","Kübelpflanze":"Note: this is a container plant. A whole plant in a pot or tub is PLANT."};
const wkQ=(la,typ)=>WK_VQ(la)+(WK_TN[typ]?"\n"+WK_TN[typ]:"");
const wkWord=t=>{t=String(t||"").toUpperCase();const W=[[/\b(PLANT|PFLANZE)\b/,"pflanze"],[/\b(LEAF|LEAVES|BLATT)\b/,"blatt"],[/\b(FLOWERS?|BL(Ü|UE)TE)\b/,"bluete"],[/\b(OTHER|ANDERE?S?)\b/,"x"]];let best=null,bi=1e9;for(const [r,v] of W){const m=r.exec(t);if(m&&m.index<bi){bi=m.index;best=v}}return best};
/*CHK-SHARED*/
/* «Stimmt etwas nicht?»: eine KI prüft eine einzelne Angabe (gleicher Text auf der Seite und im Dienst) */
const CHK_F={la:"Botanischer Name",de:"Deutscher Name",syn:"Weitere Namen",fam:"Familie",typ:"Pflanzenart",hoehe:"Wuchs (Höhe × Breite)",farben:"Blütenfarbe",bluete:"Blütezeit",laub:"Laub",st:"Standort",boden:"Boden",verw:"Verwendung",bes:"Besonderes (auch Giftigkeit)"};
const CHK_FMT={la:'Text, z. B. "Abies alba" oder mit Sorte "Acer palmatum \'Bloodgood\'"',de:"Text: der in der Schweiz gebräuchliche deutsche Name",syn:'Liste von Texten, z. B. ["Edeltanne"]',fam:'Text "Lateinisch (Deutsch)", z. B. "Pinaceae (Kieferngewächse)"',typ:"genau einer von: "+TYPEN.join(", "),hoehe:'Text "Höhe × Breite", z. B. "30–50 m × 6–10 m" oder "20–40 cm × 30 cm"',farben:"Liste aus: "+Object.keys(COL).join(", "),bluete:"[von, bis] als Monatszahlen 1–12, oder null wenn die Pflanze keine Zierblüte hat",laub:"Text, beginnt mit Immergrün, Sommergrün oder Wintergrün",st:'Buchstaben aus S (Sonne), H (Halbschatten), A (Schatten), z. B. "SH"',boden:'Text, z. B. "Frisch, humos, kalkarm"',verw:'Text, z. B. "Solitär, Hecke"',bes:'Text; ist die Pflanze giftig, beginnt er mit "Giftig (" und den giftigen Teilen'};
const chkSteck=p=>{const o={};for(const k of Object.keys(CHK_F)){const v=p[k];if(v!=null&&v!==""&&!(Array.isArray(v)&&!v.length))o[k]=v}return o};
const CHK_PROMPT=(p,f,hint,facts)=>`Du bist erfahrene Fachperson Gärtner/in EFZ in der Schweiz und prüfst eine Angabe in einer Pflanzen-Lernkartei für die Lehrabschlussprüfung.
Pflanze: «${p.la}»${p.de?` (${p.de})`:""}.
${facts&&facts.fam?`Geprüft in GBIF: Familie ${facts.fam}${facts.acc?`; heute gültiger Name ${facts.acc}`:""}.
`:""}Ganzer Steckbrief zur Einordnung: ${JSON.stringify(chkSteck(p))}
Zu prüfen ist das Feld «${CHK_F[f]}» mit dem Wert: ${JSON.stringify(p[f]==null?null:p[f])}
${hint?`Hinweis der lernenden Person (kann auch falsch sein): «${hint}»
`:""}Prüfe sorgfältig nach gesichertem Fachwissen (Schweizer Mittelland, Gärtnerpraxis; bei Zimmer- und Kübelpflanzen für die Kultur bei uns). Kleine Ungenauigkeiten, die für die Prüfung keine Rolle spielen, gelten als richtig.
Antworte NUR mit einem JSON-Objekt, ohne Text davor oder danach:
{"urteil":"stimmt" oder "falsch" oder "unsicher","vorschlag":<nur bei "falsch" der richtige Wert im Format: ${CHK_FMT[f]}; sonst null>,"grund":"kurz in 1–2 Sätzen, eigene Worte, Schweizer Schreibweise (ss statt ß)"}
Wenn du nicht wirklich sicher bist, antworte "unsicher". Erfinde nichts.`;
/* Antwort der KI streng prüfen; der Vorschlag wird wie beim Ausfüllen gesäubert (erlaubte Werte, Schreibweise) */
function chkNorm(o,f,p,facts){
  if(!o||typeof o!=="object"||Array.isArray(o)||!CHK_F[f])return null;
  const u=["stimmt","falsch","unsicher"].includes(o.urteil)?o.urteil:"unsicher";
  let v=null,has=false;
  if(u==="falsch"){
    if(f==="la"){if(typeof o.vorschlag==="string"){v=o.vorschlag.replace(/\s+/g," ").trim().slice(0,80);has=/^[A-ZÄÖÜ×]/.test(v)&&v.length>=3;if(!has)v=null}}
    else if(f==="bluete"&&o.vorschlag===null){has=true}
    else if(o.vorschlag!=null){
      let n=null;try{n=aiNorm({...chkSteck(p),[f]:o.vorschlag},p.la,facts)}catch(e){n=null}
      if(n){v=n[f];has=f==="farben"?Array.isArray(v):f==="bluete"?Array.isArray(v):Array.isArray(v)?v.length>0:!!v}
      if(!has)v=null}
  }
  const g=String(o.grund||"").replace(/ß/g,"ss").replace(/\s+/g," ").trim().slice(0,400);
  return {urteil:u,vorschlag:v,has,grund:g};
}
/*/CHK-SHARED*/
const fold=s=>String(s||"").toLowerCase().replace(/ß/g,"ss").normalize("NFD").replace(/[̀-ͯ]/g,"");
const WK_KEY="pkc:wiki9",WK_DAYS=60,WK_N=3,WK_POOL=18,WK_CHECK=10;
const WK_KINDS=[["pflanze","Ganze Pflanze"],["blatt","Blatt"],["bluete","Blüte"]];

/* Nachschlagen auf dem Server (Nachtschicht): gleicher Code wie auf der Seite, nur Anfragen mit User-Agent und Text ohne DOM */
const UA = "Pflanzenkenntnisse-Lernseite/1.0 (https://josua-eicher.pflanzenwerk.workers.dev)";
async function wkJson(u) { const r = await fetch(u, { headers: { "user-agent": UA, "api-user-agent": UA } }); if (!r.ok) throw new Error(r.status); return r.json(); }
const wkStrip = h => String(h || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0*39;|&apos;/g, "'").replace(/\s+/g, " ").trim().slice(0, 80);
/*WK-LOOKUP*/
const wkWho=t=>wkStrip(t).replace(/^\(c\)\s*/i,"").replace(/\s*\((cc[^)]*|public domain)\)\s*$/i,"").replace(/,?\s*(some|no|all) rights reserved.*$/i,"").replace(/,?\s*uploaded by\s*/i," / ").trim()||"unbekannt";
const wkOkLic=l=>!!l&&!/fair use|non-free|all rights/i.test(l);
const WK_BAD=/herbar|drawing|illustration|zeichnung|köhler|koehler|\bplates?\b|\btafel\b|\btab\.|journal|manuscript|\bletters?\b|\bpages?\b|\bseite\b|\bmaps?\b|\bkarte\b|\bstamps?\b|briefmarke|diagram|\bicons?\b|\blogo\b|\.svg|\.tif|\.gif|\bscan(ned)?\b|\bbooks?\b|\bbuch\b|bulletin|catalog|\btext\b|\bseeds?\b|\bseedlings?\b|\bsamen\b|\bfruits?\b|\bfruiting\b|\bfrucht\b|früchte|\bberr(y|ies)\b|\bbeeren?\b|\bbark\b|\brinde\b|\btrunk\b|\bstamm\b|pollen|microscop|mikroskop|disease|krankheit|\bpests?\b|\binsects?\b|insekt|\blarvae?\b|raupe|\bbees?\b|\bbienen?\b|butterfl|schmetterling|\bgalls?\b|\bgalle\b|\broots?\b|\bwurzeln?\b|\bbuds?\b|\bknospen?\b|\bbulbs?\b|\bzwiebeln?\b|\bwood\b|\bholz\b|\bstumps?\b|\bmature cones?\b|\bseed cones?\b|\bzapfen\b|\bfungus\b|\bfungi\b|\bpilz|\bspores?\b|\bsori\b|\bmarket\b|\bmarkt\b|\bfood\b|\bdish\b|\bdried\b|\bgetrocknet/i;
/* Stichwörter je Organ – für Bildtitel und Ordnernamen */
const WK_KW={blatt:/\b(leaf|leaves|foliage|blatt|blätter|laub|needles?|nadeln?|fronds?|wedel|twigs?|zweige?|shoots?|austrieb|autumn colou?rs?|herbstfärbung)\b/i,
  bluete:/\b(flowers?|flowering|blossoms?|bloom|in bloom|inflorescences?|blüten?|blütenstand|blühend|catkins?|kätzchen|panicles?|rispen?|umbels?|dolden?|male cones?|pollen cones?|strobili)\b/i,
  pflanze:/\b(habit|habitus|whole plant|in situ|in garden|in cultivation|cultivated|specimen|tree|trees|shrub|shrubs|bush|plants?|strauch|baum|gesamtansicht|wuchs|hedge|hecke|solitär)\b/i};
const wkKindOf=t=>{const h=Object.keys(WK_KW).filter(k=>WK_KW[k].test(t));return h.length===1?h[0]:""};
const CM="https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=480";
const cmBig=u=>u.replace(/\/480px-/,"/1280px-");
function cmItems(j,need){
  const out=[];const pages=Object.values((j.query&&j.query.pages)||{}).sort((x,y)=>(x.index||0)-(y.index||0));
  for(const f of pages){const ii=f.imageinfo&&f.imageinfo[0];if(!ii||!ii.thumburl)continue;
    if(need&&!fold(f.title).includes(fold(need)))continue;
    if(!/\.(jpe?g|png|webp)$/i.test(f.title)||WK_BAD.test(f.title))continue;
    const m=ii.extmetadata||{},l=wkStrip(m.LicenseShortName&&m.LicenseShortName.value);if(!wkOkLic(l))continue;
    out.push({u:ii.thumburl,b:cmBig(ii.thumburl),a:wkWho(m.Artist&&m.Artist.value),l,d:ii.descriptionurl||"",s:"Wikimedia Commons",t:f.title})}
  return out;
}
/* 1) Wikidata: genaue Art über den botanischen Namen (P225) → Commons-Ordner (P373) und Hauptbild (P18) */
async function wkData(la){
  const j=await wkJson(`https://www.wikidata.org/w/api.php?action=query&format=json&origin=*&list=search&srlimit=1&srsearch=${encodeURIComponent('haswbstatement:"P225='+la+'"')}`);
  const q=((j.query&&j.query.search)||[])[0];if(!q)return {};
  const e=await wkJson(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&props=claims|sitelinks&ids=${q.title}`);
  const c=(e.entities&&e.entities[q.title])||{},cl=c.claims||{};
  const v=p=>{const x=(cl[p]||[])[0];return x&&x.mainsnak&&x.mainsnak.datavalue&&x.mainsnak.datavalue.value};
  const sl=c.sitelinks||{},wiki=sl.dewiki?`https://de.wikipedia.org/wiki/${encodeURIComponent(sl.dewiki.title)}`:sl.enwiki?`https://en.wikipedia.org/wiki/${encodeURIComponent(sl.enwiki.title)}`:"";
  return {cat:v("P373")||"",img:v("P18")||"",wiki};
}
/* 2) Commons-Ordner der Art und seine Unterordner «… leaves / flowers / habitus» */
async function wkCats(cat){
  const out={blatt:[],bluete:[],pflanze:[]};if(!cat)return out;
  const j=await wkJson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&list=categorymembers&cmtype=subcat&cmlimit=200&cmtitle=${encodeURIComponent("Category:"+cat)}`);
  const subs=((j.query&&j.query.categorymembers)||[]).map(c=>c.title).filter(t=>!WK_BAD.test(t));
  const jobs=[];
  for(const t of subs){const k=wkKindOf(t.replace(/^Category:/,"").replace(cat,""));if(!k)continue;
    jobs.push(wkJson(CM+"&generator=categorymembers&gcmtype=file&gcmlimit=20&gcmtitle="+encodeURIComponent(t)).then(r=>{out[k].push(...cmItems(r).map(x=>({...x,z:1})))}).catch(()=>{}))}
  await Promise.all(jobs);return out;
}
/* 3) Pl@ntNet-Beobachtungen über GBIF: jedes Foto hat das Organ (leaf/flower/habit) vom Fotografen markiert */
const PN_DS="7a3679ef-5582-4aaa-81f0-8c2545cafc81";
const PN_ORG={leaf:"blatt",flower:"bluete",habit:"pflanze"};
async function wkPlantnet(la){
  const out={blatt:[],bluete:[],pflanze:[]};
  const j=await wkJson(`https://api.gbif.org/v1/occurrence/search?datasetKey=${PN_DS}&scientificName=${encodeURIComponent(la)}&mediaType=StillImage&limit=150`);
  for(const o of (j.results||[])){
    const ex=((o.extensions||{})["http://rs.tdwg.org/ac/terms/Multimedia"])||[];
    for(const m of ex){
      const k=PN_ORG[String(m["http://rs.tdwg.org/ac/terms/subjectPart"]||"").toLowerCase()];if(!k)continue;
      const src=String(m["http://rs.tdwg.org/ac/terms/accessURI"]||"");if(!/^https:\/\/bs\.plantnet\.org\/image\/o\//.test(src))continue;
      const lic=String(m["http://ns.adobe.com/xap/1.0/rights/UsageTerms"]||"");if(!/^cc/i.test(lic))continue;
      out[k].push({u:src.replace("/image/o/","/image/m/"),b:src,a:wkWho(m["http://purl.org/dc/terms/creator"]||m["http://ns.adobe.com/xap/1.0/rights/Owner"]),l:lic.toUpperCase().replace(/^CC-/,"CC "),d:String(m["http://purl.org/dc/terms/source"]||`https://www.gbif.org/occurrence/${o.key}`),s:"Pl@ntNet",z:1});
    }
  }
  return out;
}
/* 4) iNaturalist: nur Beobachtungen, bei denen jemand «blüht» markiert hat → Blüte */
const INAT="https://api.inaturalist.org/v1";
const INAT_LIC="cc0,cc-by,cc-by-sa,cc-by-nc,cc-by-nc-sa,cc-by-nd,cc-by-nc-nd";
function inPhoto(ph,obs){if(!ph||!ph.url||!ph.license_code)return null;
  const base=ph.url.replace(/\/(square|thumb|small|medium|large|original)\.([a-z]+)(\?.*)?$/i,"/");
  const ext=(/\.([a-z]+)(\?.*)?$/i.exec(ph.url)||[])[1]||"jpg";
  return {u:base+"medium."+ext,b:base+"large."+ext,a:wkWho(ph.attribution),l:ph.license_code.toUpperCase().replace(/^CC-/,"CC "),d:obs?`https://www.inaturalist.org/observations/${obs}`:`https://www.inaturalist.org/photos/${ph.id}`,s:"iNaturalist"}}
async function wkInatFlower(la){
  const t=await wkJson(`${INAT}/taxa?q=${encodeURIComponent(la)}&is_active=true&per_page=5`);
  const tx=(t.results||[]).find(x=>fold(x.name)===fold(la));if(!tx)return [];
  const r=await wkJson(`${INAT}/observations?taxon_id=${tx.id}&photos=true&quality_grade=research&photo_license=${INAT_LIC}&per_page=20&order_by=votes&term_id=12&term_value_id=13`);
  return (r.results||[]).map(o=>inPhoto((o.photos||[])[0],o.id)).filter(Boolean).map(x=>({...x,z:1}));
}
/* 5) Openverse (u. a. Flickr): nur wenn der Bildtitel Art UND Organ nennt */
async function wkOpenverse(la,k){
  const w={blatt:"leaf",bluete:"flower",pflanze:"plant"}[k];
  const j=await wkJson(`https://api.openverse.org/v1/images/?q=${encodeURIComponent('"'+la+'" '+w)}&license_type=all-cc&page_size=20&mature=false`);
  return (j.results||[]).filter(x=>x.source!=="wikimedia"&&x.thumbnail&&fold(x.title).includes(fold(la.split(" ")[0]))&&wkKindOf(x.title||"")===k&&!WK_BAD.test(x.title||""))
    .map(x=>({u:x.thumbnail,b:x.url||x.thumbnail,a:wkWho(x.creator),l:("CC "+String(x.license||"").toUpperCase()+" "+(x.license_version||"")).replace("CC CC0","CC0").trim(),d:x.foreign_landing_url||"",s:"Openverse / "+(x.source||"")}));
}
/* 6) Commons-Volltextsuche: nur Treffer, deren Dateiname Art UND genau ein Organ nennt */
async function wkCommons(la,k){
  const w={blatt:"leaf OR leaves OR Blatt OR Blätter OR foliage",bluete:"flower OR flowers OR Blüte OR Blüten OR inflorescence",pflanze:"habitus OR habit OR shrub OR tree OR Strauch OR Baum"}[k];
  const j=await wkJson(CM+"&generator=search&gsrnamespace=6&gsrlimit=25&gsrsearch="+encodeURIComponent(`"${la}" (${w}) filetype:bitmap`));
  return cmItems(j,la.split(" ")[0]).filter(x=>wkKindOf(x.t.replace(/^File:/,""))===k);
}
/* Kandidaten je Reihe sammeln (ohne KI) – auch der Worker braucht das für die Nachtschicht */
async function wkCands(la){
  const E={blatt:[],bluete:[],pflanze:[]};
  const wd=await wkData(la).catch(()=>({}));
  const cat=wd.cat||la;
  const [cats,pn,fl,lead]=await Promise.all([
    wkCats(cat).catch(()=>E),
    wkPlantnet(la).catch(()=>E),
    wkInatFlower(la).catch(()=>[]),
    wd.img?wkJson(CM+"&titles="+encodeURIComponent("File:"+wd.img)).then(r=>cmItems(r)).catch(()=>[]):Promise.resolve([])]);
  const pool={pflanze:cats.pflanze.concat(pn.pflanze),blatt:cats.blatt.concat(pn.blatt),bluete:cats.bluete.concat(pn.bluete,fl)};
  /* Hauptbild von Wikidata: Ordnung nach Dateiname, sonst «Ganze Pflanze» – die Prüfung unten entscheidet */
  for(const x of lead){const k=wkKindOf(x.t||"")||"pflanze";pool[k].unshift({...x,s:"Wikipedia"})}
  /* zu wenig? dann vorsichtige Zusatzquellen */
  await Promise.all(Object.keys(pool).map(async k=>{
    if(pool[k].length>=WK_N*2)return;
    const [ov,cs]=await Promise.all([wkOpenverse(la,k).catch(()=>[]),wkCommons(la,k).catch(()=>[])]);
    pool[k]=pool[k].concat(cs,ov);
  }));
  /* Kandidaten je Reihe, ohne doppelte */
  const seen=new Set(),cand=[];
  for(const [k] of WK_KINDS)pool[k]=pool[k].filter(x=>x&&x.u&&!seen.has(x.u)&&seen.add(x.u)).map(x=>({...x,k}));
  for(const [k] of WK_KINDS)cand.push(...pool[k].slice(0,WK_CHECK));
  return {wd,pool,cand};
}
/*/WK-LOOKUP*/
const LISTE = [{"la": "Abies alba", "typ": "Nadelgehölz"}, {"la": "Ageratum houstonianum", "typ": "Beet-/Balkonpflanze"}, {"la": "Allium schoenoprasum", "typ": "Kraut/Gemüse"}, {"la": "Alternanthera ficoidea", "typ": "Beet-/Balkonpflanze"}, {"la": "Antirrhinum majus", "typ": "Beet-/Balkonpflanze"}, {"la": "Argyranthemum frutescens", "typ": "Kübelpflanze"}, {"la": "Begonia Semperflorens-Gruppe", "typ": "Beet-/Balkonpflanze"}, {"la": "Betula pendula", "typ": "Baum"}, {"la": "Bidens ferulifolia", "typ": "Beet-/Balkonpflanze"}, {"la": "Calendula officinalis", "typ": "Beet-/Balkonpflanze"}, {"la": "Calluna vulgaris", "typ": "Strauch"}, {"la": "Corylus avellana", "typ": "Strauch"}, {"la": "Dahlia Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Erica gracilis", "typ": "Kübelpflanze"}, {"la": "Euphorbia hypericifolia", "typ": "Beet-/Balkonpflanze"}, {"la": "Fagus sylvatica", "typ": "Baum"}, {"la": "Fuchsia fulgens", "typ": "Kübelpflanze"}, {"la": "Gazania Cultivars", "typ": "Beet-/Balkonpflanze"}, {"la": "Helianthus annuus", "typ": "Beet-/Balkonpflanze"}, {"la": "Helichrysum petiolare", "typ": "Beet-/Balkonpflanze"}, {"la": "Impatiens Neuguinea-Gruppe", "typ": "Beet-/Balkonpflanze"}, {"la": "Lantana camara", "typ": "Kübelpflanze"}, {"la": "Larix decidua", "typ": "Nadelgehölz"}, {"la": "Levisticum officinale", "typ": "Kraut/Gemüse"}, {"la": "Ocimum basilicum", "typ": "Kraut/Gemüse"}, {"la": "Origanum vulgare", "typ": "Kraut/Gemüse"}, {"la": "Pelargonium Peltatum-Gruppe", "typ": "Beet-/Balkonpflanze"}, {"la": "Pelargonium Zonale-Gruppe", "typ": "Beet-/Balkonpflanze"}, {"la": "Petroselinum crispum", "typ": "Kraut/Gemüse"}, {"la": "Picea abies", "typ": "Nadelgehölz"}, {"la": "Pilea microphylla", "typ": "Zimmerpflanze"}, {"la": "Plectranthus forsteri", "typ": "Kübelpflanze"}, {"la": "Quercus robur", "typ": "Baum"}, {"la": "Rosmarinus officinalis", "typ": "Kraut/Gemüse"}, {"la": "Rudbeckia fulgida", "typ": "Staude"}, {"la": "Salvia farinacea", "typ": "Beet-/Balkonpflanze"}, {"la": "Salvia officinalis", "typ": "Kraut/Gemüse"}, {"la": "Sedum sieboldii", "typ": "Staude"}, {"la": "Skimmia japonica", "typ": "Strauch"}, {"la": "Sorbus aucuparia", "typ": "Baum"}, {"la": "Thymus vulgaris", "typ": "Kraut/Gemüse"}, {"la": "Ceropegia linearis", "typ": "Zimmerpflanze"}, {"la": "Kalanchoe blossfeldiana", "typ": "Zimmerpflanze"}, {"la": "Euphorbia pulcherrima", "typ": "Zimmerpflanze"}, {"la": "Cyclamen persicum", "typ": "Zimmerpflanze"}, {"la": "Viola cornuta", "typ": "Staude"}, {"la": "Tagetes patula", "typ": "Beet-/Balkonpflanze"}, {"la": "Acer palmatum", "typ": "Strauch"}, {"la": "Ilex aquifolium", "typ": "Strauch"}, {"la": "Lavandula angustifolia", "typ": "Strauch"}, {"la": "Rosa canina", "typ": "Strauch"}, {"la": "Sambucus nigra", "typ": "Strauch"}, {"la": "Alchemilla mollis", "typ": "Staude"}, {"la": "Echinacea purpurea", "typ": "Staude"}, {"la": "Monstera deliciosa", "typ": "Zimmerpflanze"}, {"la": "Ficus elastica", "typ": "Zimmerpflanze"}, {"la": "Hedera helix", "typ": "Kletterpflanze"}, {"la": "Imperata cylindrica", "typ": "Gras/Farn"}, {"la": "Miscanthus sinensis", "typ": "Gras/Farn"}, {"la": "Festuca glauca", "typ": "Gras/Farn"}, {"la": "Nephrolepis exaltata", "typ": "Zimmerpflanze"}, {"la": "Amaranthus caudatus", "typ": "Beet-/Balkonpflanze"}, {"la": "Callistephus chinensis", "typ": "Beet-/Balkonpflanze"}, {"la": "Citrus limon", "typ": "Kübelpflanze"}, {"la": "Olea europaea", "typ": "Kübelpflanze"}, {"la": "Pulsatilla vulgaris", "typ": "Staude"}, {"la": "Ficus benjamina", "typ": "Zimmerpflanze"}, {"la": "Abies nordmanniana", "typ": "Nadelgehölz"}, {"la": "Thuja occidentalis", "typ": "Nadelgehölz"}, {"la": "Ficus pumila", "typ": "Kletterpflanze"}, {"la": "Achillea millefolium", "typ": "Staude"}, {"la": "Aconitum napellus", "typ": "Staude"}, {"la": "Hyacinthus orientalis", "typ": "Zwiebel/Knolle"}, {"la": "Muscari armeniacum", "typ": "Zwiebel/Knolle"}, {"la": "Ligustrum vulgare", "typ": "Strauch"}, {"la": "Cornus mas", "typ": "Strauch"}, {"la": "Spiraea japonica", "typ": "Strauch"}, {"la": "Tilia cordata", "typ": "Baum"}, {"la": "Saintpaulia ionantha", "typ": "Zimmerpflanze"}, {"la": "Gaultheria procumbens", "typ": "Strauch"}, {"la": "Dieffenbachia seguine", "typ": "Zimmerpflanze"}, {"la": "Rhododendron simsii", "typ": "Zimmerpflanze"}, {"la": "Oxalis tetraphylla", "typ": "Zwiebel/Knolle"}, {"la": "Epipremnum aureum", "typ": "Zimmerpflanze"}, {"la": "Kalanchoe beharensis", "typ": "Sukkulente"}, {"la": "Vinca minor", "typ": "Staude"}, {"la": "Ficus carica", "typ": "Kübelpflanze"}, {"la": "Crassula ovata", "typ": "Sukkulente"}, {"la": "Aloe vera", "typ": "Sukkulente"}, {"la": "Beaucarnea recurvata", "typ": "Sukkulente"}, {"la": "Dracaena reflexa", "typ": "Zimmerpflanze"}, {"la": "Asparagus densiflorus", "typ": "Zimmerpflanze"}, {"la": "Lobularia maritima", "typ": "Beet-/Balkonpflanze"}, {"la": "Ipomoea batatas", "typ": "Kraut/Gemüse"}, {"la": "Verbena Cultivars", "typ": "Beet-/Balkonpflanze"}, {"la": "Nemesia strumosa", "typ": "Beet-/Balkonpflanze"}, {"la": "Brachyscome multifida", "typ": "Beet-/Balkonpflanze"}, {"la": "Santolina chamaecyparissus", "typ": "Strauch"}, {"la": "Thunbergia alata", "typ": "Kletterpflanze"}, {"la": "Cleome houtteana", "typ": "Beet-/Balkonpflanze"}, {"la": "Dianthus barbatus", "typ": "Staude"}, {"la": "Portulaca grandiflora", "typ": "Beet-/Balkonpflanze"}, {"la": "Glechoma hederacea", "typ": "Wildpflanze"}, {"la": "Heliotropium arborescens", "typ": "Kübelpflanze"}, {"la": "Echeveria elegans", "typ": "Sukkulente"}, {"la": "Bougainvillea glabra", "typ": "Kübelpflanze"}, {"la": "Ginkgo biloba", "typ": "Baum"}, {"la": "Hydrangea macrophylla", "typ": "Strauch"}, {"la": "Erigeron annuus", "typ": "Wildpflanze"}, {"la": "Agave americana", "typ": "Sukkulente"}, {"la": "Eriocapitella japonica", "typ": "Staude"}, {"la": "Brugmansia suaveolens", "typ": "Kübelpflanze"}, {"la": "Hylotelephium", "typ": "Staude"}, {"la": "Callistemon rugulosus", "typ": "Kübelpflanze"}, {"la": "Schlumbergera × buckleyi", "typ": "Zimmerpflanze"}, {"la": "Citrus sinensis", "typ": "Kübelpflanze"}, {"la": "Viola × wittrockiana", "typ": "Beet-/Balkonpflanze"}, {"la": "Laurus nobilis", "typ": "Kübelpflanze"}, {"la": "Acer rubrum", "typ": "Baum"}, {"la": "Lycianthes rantonnetii", "typ": "Kübelpflanze"}, {"la": "Prunus spinosa", "typ": "Strauch"}, {"la": "Nerium oleander", "typ": "Kübelpflanze"}, {"la": "Pteridium aquilinum", "typ": "Gras/Farn"}, {"la": "Solanum jasminoides", "typ": "Kletterpflanze"}, {"la": "Polypodium vulgare", "typ": "Gras/Farn"}, {"la": "Trachycarpus fortunei", "typ": "Kübelpflanze"}, {"la": "Lilium Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Achillea filipendulina", "typ": "Staude"}, {"la": "Musa basjoo", "typ": "Kübelpflanze"}, {"la": "Anemone x hybrida", "typ": "Staude"}, {"la": "Sedum album", "typ": "Staude"}, {"la": "Aster Dumosus-Gruppe", "typ": "Staude"}, {"la": "Geranium himalayense", "typ": "Staude"}, {"la": "Aubrieta Cultivars", "typ": "Staude"}, {"la": "Salvia nemorosa", "typ": "Staude"}, {"la": "Aurinia saxatilis", "typ": "Staude"}, {"la": "Trollius europaeus", "typ": "Staude"}, {"la": "Brunnera macrophylla", "typ": "Staude"}, {"la": "Heuchera americana", "typ": "Staude"}, {"la": "Campanula persicifolia", "typ": "Staude"}, {"la": "Aster amellus", "typ": "Staude"}, {"la": "Ceratostigma plumbaginoides", "typ": "Staude"}, {"la": "Helichrysum italicum", "typ": "Strauch"}, {"la": "Convallaria majalis", "typ": "Staude"}, {"la": "Rumex acetosa", "typ": "Kraut/Gemüse"}, {"la": "Crocus vernus", "typ": "Zwiebel/Knolle"}, {"la": "Tulipa Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Delphinium Pacific-Giant-Gruppe", "typ": "Staude"}, {"la": "Narcissus Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Dicentra spectabilis", "typ": "Staude"}, {"la": "Crocus Hybriden", "typ": "Zwiebel/Knolle"}, {"la": "Galanthus nivalis", "typ": "Zwiebel/Knolle"}, {"la": "Prunus serrulata", "typ": "Baum"}, {"la": "Geranium sanguineum", "typ": "Staude"}, {"la": "Spiraea × vanhouttei", "typ": "Strauch"}, {"la": "Iberis sempervirens", "typ": "Staude"}, {"la": "Berberis aquifolium", "typ": "Strauch"}, {"la": "Liatris spicata", "typ": "Staude"}, {"la": "Forsythia × intermedia", "typ": "Strauch"}, {"la": "Melissa officinalis", "typ": "Staude"}, {"la": "Hamamelis mollis", "typ": "Strauch"}, {"la": "Mentha x piperita", "typ": "Staude"}, {"la": "Weigela Cultivars", "typ": "Strauch"}, {"la": "Narcissus Gruppen", "typ": "Zwiebel/Knolle"}, {"la": "Malus Cultivars", "typ": "Baum"}, {"la": "Paeonia Lactiflora-Gruppe", "typ": "Staude"}, {"la": "Lythrum salicaria", "typ": "Staude"}, {"la": "Phlox Paniculata-Gruppe", "typ": "Staude"}, {"la": "Scindapsus pictus", "typ": "Zimmerpflanze"}, {"la": "Phlox Subulata-Gruppe", "typ": "Staude"}, {"la": "Heptapleurum arboricola", "typ": "Zimmerpflanze"}, {"la": "Sedum", "typ": "Staude"}, {"la": "Fittonia verschaffeltii", "typ": "Zimmerpflanze"}, {"la": "Sedum floriferum", "typ": "Staude"}, {"la": "Iris sibirica", "typ": "Staude"}, {"la": "Tulipa Gruppen", "typ": "Zwiebel/Knolle"}, {"la": "Betonica officinalis", "typ": "Staude"}, {"la": "Anthurium andraeanum", "typ": "Zimmerpflanze"}, {"la": "Carduus defloratus", "typ": "Wildpflanze"}, {"la": "Begonia Rex-Gruppe", "typ": "Zimmerpflanze"}, {"la": "Carlina acaulis", "typ": "Staude"}, {"la": "Chlorophytum comosum", "typ": "Zimmerpflanze"}, {"la": "Ballota nigra", "typ": "Wildpflanze"}, {"la": "Chrysanthemum x grandiflorum", "typ": "Staude"}, {"la": "Fragaria vesca", "typ": "Staude"}, {"la": "Dracaena fragrans", "typ": "Zimmerpflanze"}, {"la": "Colchicum autumnale", "typ": "Zwiebel/Knolle"}, {"la": "Gerbera jamesonii", "typ": "Zimmerpflanze"}, {"la": "Crocus sativus", "typ": "Zwiebel/Knolle"}, {"la": "Phalaenopsis Cultivars", "typ": "Zimmerpflanze"}, {"la": "Heuchera villosa", "typ": "Staude"}, {"la": "Primula Cultivars", "typ": "Staude"}, {"la": "Rumex sanguineus", "typ": "Kraut/Gemüse"}, {"la": "Schefflera arboricola", "typ": "Zimmerpflanze"}, {"la": "Rhododendron impeditum", "typ": "Strauch"}, {"la": "Spathiphyllum wallisii", "typ": "Zimmerpflanze"}, {"la": "Ajuga reptans", "typ": "Staude"}, {"la": "Yucca elephantipes", "typ": "Zimmerpflanze"}, {"la": "Viola palustris", "typ": "Staude"}, {"la": "Bellis perennis", "typ": "Staude"}, {"la": "Trapa natans", "typ": "Wasserpflanze"}, {"la": "Canna indica", "typ": "Zwiebel/Knolle"}, {"la": "Rosa palustris", "typ": "Strauch"}, {"la": "Erysimum x allionii", "typ": "Beet-/Balkonpflanze"}, {"la": "Lemna minor", "typ": "Wasserpflanze"}, {"la": "Iresine diffusa", "typ": "Beet-/Balkonpflanze"}, {"la": "Phlox subulata", "typ": "Staude"}, {"la": "Fuchsia Cultivars", "typ": "Beet-/Balkonpflanze"}, {"la": "Sauromatum venosum", "typ": "Zwiebel/Knolle"}, {"la": "Impatiens walleriana", "typ": "Beet-/Balkonpflanze"}, {"la": "Amorphophallus konjac", "typ": "Zwiebel/Knolle"}, {"la": "Lobelia erinus", "typ": "Beet-/Balkonpflanze"}, {"la": "Dracunculus vulgaris", "typ": "Zwiebel/Knolle"}, {"la": "Myosotis sylvatica", "typ": "Beet-/Balkonpflanze"}, {"la": "Alocasia platinum", "typ": "Zimmerpflanze"}, {"la": "Nicotiana x sanderae", "typ": "Beet-/Balkonpflanze"}, {"la": "Alocasia micholitziana", "typ": "Zimmerpflanze"}, {"la": "Petunia x atkinsiana", "typ": "Beet-/Balkonpflanze"}, {"la": "Alocasia macrorrhizos", "typ": "Zimmerpflanze"}, {"la": "Rudbeckia hirta", "typ": "Beet-/Balkonpflanze"}, {"la": "Philodendron gloriosum", "typ": "Zimmerpflanze"}, {"la": "Salvia splendens", "typ": "Beet-/Balkonpflanze"}, {"la": "Hoya australis", "typ": "Zimmerpflanze"}, {"la": "Sanvitalia procumbens", "typ": "Beet-/Balkonpflanze"}, {"la": "Monstera dubia", "typ": "Zimmerpflanze"}, {"la": "Senecio cineraria", "typ": "Beet-/Balkonpflanze"}, {"la": "Monstera adansonii", "typ": "Zimmerpflanze"}, {"la": "Viola x wittrockiana", "typ": "Beet-/Balkonpflanze"}, {"la": "Monstera esqueleto", "typ": "Zimmerpflanze"}, {"la": "Zinnia elegans", "typ": "Beet-/Balkonpflanze"}, {"la": "Calathea lancifolia", "typ": "Zimmerpflanze"}, {"la": "Acer campestre", "typ": "Baum"}, {"la": "Monstera minima", "typ": "Zimmerpflanze"}, {"la": "Amelanchier lamarckii", "typ": "Strauch"}, {"la": "Sansevieria cylindrica", "typ": "Sukkulente"}, {"la": "Buxus sempervirens", "typ": "Strauch"}, {"la": "Jasminum officinale", "typ": "Kletterpflanze"}, {"la": "Carpinus betulus", "typ": "Baum"}, {"la": "Silybum marianum", "typ": "Kraut/Gemüse"}, {"la": "Caryopteris x clandonensis", "typ": "Strauch"}, {"la": "Zaluzianskya ovata", "typ": "Beet-/Balkonpflanze"}, {"la": "Chamaecyparis obtusa", "typ": "Nadelgehölz"}, {"la": "Stevia rebaudiana", "typ": "Kraut/Gemüse"}, {"la": "Clematis montana", "typ": "Kletterpflanze"}, {"la": "Humulus lupulus", "typ": "Kletterpflanze"}, {"la": "Crataegus laevigata", "typ": "Strauch"}, {"la": "Curcuma longa", "typ": "Kraut/Gemüse"}, {"la": "Cytisus x praecox", "typ": "Strauch"}, {"la": "Zingiber officinale", "typ": "Kraut/Gemüse"}, {"la": "Erica carnea", "typ": "Strauch"}, {"la": "Rheum rhabarbarum", "typ": "Kraut/Gemüse"}, {"la": "Forsythia x intermedia", "typ": "Strauch"}, {"la": "Coleus scutellarioides", "typ": "Beet-/Balkonpflanze"}, {"la": "Hamamelis x intermedia", "typ": "Strauch"}, {"la": "Scabiosa atropurpurea", "typ": "Beet-/Balkonpflanze"}, {"la": "Hibiscus syriacus", "typ": "Strauch"}, {"la": "Aquilegia vulgaris", "typ": "Staude"}, {"la": "Jasminum nudiflorum", "typ": "Strauch"}, {"la": "Lewisia cotyledon", "typ": "Staude"}, {"la": "Magnolia stellata", "typ": "Strauch"}, {"la": "Petunia × atkinsiana", "typ": "Beet-/Balkonpflanze"}, {"la": "Parthenocissus tricuspidata", "typ": "Kletterpflanze"}, {"la": "Jacobaea maritima", "typ": "Beet-/Balkonpflanze"}, {"la": "Phyllostachys aurea", "typ": "Gras/Farn"}, {"la": "Kalanchoe ceratophylla", "typ": "Sukkulente"}, {"la": "Pinus mugo", "typ": "Nadelgehölz"}, {"la": "Euphorbia peplus", "typ": "Wildpflanze"}, {"la": "Potentilla fruticosa", "typ": "Strauch"}, {"la": "Salvia microphylla", "typ": "Strauch"}, {"la": "Rhododendron Catawbiense-Gruppe", "typ": "Strauch"}, {"la": "Aristaloe aristata", "typ": "Sukkulente"}, {"la": "Rosa Gruppen", "typ": "Strauch"}, {"la": "Fuchsia magellanica", "typ": "Strauch"}, {"la": "Syringa vulgaris", "typ": "Strauch"}, {"la": "Pelargonium × hortorum", "typ": "Beet-/Balkonpflanze"}, {"la": "Taxus baccata", "typ": "Nadelgehölz"}, {"la": "Mesembryanthemum cordifolium", "typ": "Sukkulente"}, {"la": "Viburnum lantana", "typ": "Strauch"}, {"la": "Ensete ventricosum", "typ": "Kübelpflanze"}, {"la": "Weigela", "typ": "Strauch"}, {"la": "Aloe arborescens", "typ": "Sukkulente"}, {"la": "Wisteria sinensis", "typ": "Kletterpflanze"}, {"la": "Aeonium arboreum", "typ": "Sukkulente"}, {"la": "Asplenium scolopendrium", "typ": "Gras/Farn"}, {"la": "Sempervivum tectorum", "typ": "Staude"}, {"la": "Aster novae-angliae", "typ": "Staude"}, {"la": "Chaenomeles speciosa", "typ": "Strauch"}, {"la": "Aster novi-belgii", "typ": "Staude"}, {"la": "Ipomoea indica", "typ": "Kletterpflanze"}, {"la": "Astilbe Arendsii-Gruppe", "typ": "Staude"}, {"la": "Athyrium filix-femina", "typ": "Gras/Farn"}, {"la": "Bergenia", "typ": "Staude"}, {"la": "Carex morrowii", "typ": "Gras/Farn"}, {"la": "Cortaderia selloana", "typ": "Gras/Farn"}, {"la": "Digitalis purpurea", "typ": "Staude"}, {"la": "Doronicum orientale", "typ": "Staude"}, {"la": "Dryopteris filix-mas", "typ": "Gras/Farn"}, {"la": "Fritillaria imperialis", "typ": "Zwiebel/Knolle"}, {"la": "Oenothera lindheimeri", "typ": "Staude"}, {"la": "Gentiana acaulis", "typ": "Staude"}, {"la": "Gypsophila paniculata", "typ": "Staude"}, {"la": "Helenium x cultorum", "typ": "Staude"}, {"la": "Helleborus niger", "typ": "Staude"}, {"la": "Hemerocallis Cultivars", "typ": "Staude"}, {"la": "Heuchera x brizoides", "typ": "Staude"}, {"la": "Hosta sieboldiana", "typ": "Staude"}, {"la": "Hypericum calycinum", "typ": "Strauch"}, {"la": "Iris Germanica-Gruppe", "typ": "Staude"}, {"la": "Lamiastrum galeobdolon", "typ": "Staude"}, {"la": "Leontopodium alpinum", "typ": "Staude"}, {"la": "Leucanthemum Superbum-Gruppe", "typ": "Staude"}, {"la": "Leucojum vernum", "typ": "Zwiebel/Knolle"}, {"la": "Lilium Gruppen", "typ": "Zwiebel/Knolle"}, {"la": "Lysimachia punctata", "typ": "Staude"}, {"la": "Nymphaea lotus", "typ": "Wasserpflanze"}, {"la": "Papaver orientale", "typ": "Staude"}, {"la": "Pennisetum alopecuroides", "typ": "Gras/Farn"}, {"la": "Physalis alkekengi", "typ": "Staude"}, {"la": "Scilla siberica", "typ": "Zwiebel/Knolle"}, {"la": "Acer platanoides", "typ": "Baum"}, {"la": "Acer pseudoplatanus", "typ": "Baum"}, {"la": "Aesculus hippocastanum", "typ": "Baum"}, {"la": "Callicarpa bodinieri", "typ": "Strauch"}, {"la": "Clematis Cultivars", "typ": "Kletterpflanze"}, {"la": "Cotinus coggygria", "typ": "Strauch"}, {"la": "Euonymus europaeus", "typ": "Strauch"}, {"la": "Fraxinus excelsior", "typ": "Baum"}, {"la": "Ilex verticillata", "typ": "Strauch"}, {"la": "Juniperus communis", "typ": "Nadelgehölz"}, {"la": "Juniperus procumbens", "typ": "Nadelgehölz"}, {"la": "Kolkwitzia amabilis", "typ": "Strauch"}, {"la": "Laburnum x watereri", "typ": "Baum"}, {"la": "Mahonia aquifolium", "typ": "Strauch"}, {"la": "Malus domestica", "typ": "Baum"}, {"la": "Perovskia atriplicifolia", "typ": "Strauch"}, {"la": "Picea pungens", "typ": "Nadelgehölz"}, {"la": "Pinus nigra", "typ": "Nadelgehölz"}, {"la": "Pinus sylvestris", "typ": "Nadelgehölz"}, {"la": "Platanus x hispanica", "typ": "Baum"}, {"la": "Prunus cerasifera", "typ": "Baum"}, {"la": "Ribes sanguineum", "typ": "Strauch"}, {"la": "Rubus idaeus", "typ": "Strauch"}, {"la": "Salix caprea", "typ": "Strauch"}, {"la": "Spiraea x vanhouttei", "typ": "Strauch"}, {"la": "Vaccinium myrtillus", "typ": "Strauch"}, {"la": "Viburnum opulus", "typ": "Strauch"}, {"la": "Viburnum x bodnantense", "typ": "Strauch"}, {"la": "Adiantum raddianum", "typ": "Gras/Farn"}, {"la": "Aechmea fasciata", "typ": "Zimmerpflanze"}, {"la": "Aeschynanthus radicans", "typ": "Zimmerpflanze"}, {"la": "Aglaonema commutatum", "typ": "Zimmerpflanze"}, {"la": "Alocasia sanderiana", "typ": "Zimmerpflanze"}, {"la": "Alstroemeria Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Ananas comosus", "typ": "Zimmerpflanze"}, {"la": "Anemone coronaria", "typ": "Zwiebel/Knolle"}, {"la": "Araucaria heterophylla", "typ": "Nadelgehölz"}, {"la": "Aspidistra elatior", "typ": "Zimmerpflanze"}, {"la": "Asplenium nidus", "typ": "Gras/Farn"}, {"la": "Begonia Elatior-Gruppe", "typ": "Zimmerpflanze"}, {"la": "Calathea crocata", "typ": "Zimmerpflanze"}, {"la": "Calathea makoyana", "typ": "Zimmerpflanze"}, {"la": "Campanula portenschlagiana", "typ": "Staude"}, {"la": "Capsicum annuum", "typ": "Kraut/Gemüse"}, {"la": "Carex brunnea", "typ": "Gras/Farn"}, {"la": "Chamaedorea elegans", "typ": "Zimmerpflanze"}, {"la": "Cissus alata", "typ": "Kletterpflanze"}, {"la": "Clivia miniata", "typ": "Zimmerpflanze"}, {"la": "Codiaeum variegatum", "typ": "Zimmerpflanze"}, {"la": "Coffea arabica", "typ": "Zimmerpflanze"}, {"la": "Cordyline fruticosa", "typ": "Zimmerpflanze"}, {"la": "Cryptanthus bivittatus", "typ": "Zimmerpflanze"}, {"la": "Cymbidium Cultivars", "typ": "Zimmerpflanze"}, {"la": "Cyperus alternifolius", "typ": "Gras/Farn"}, {"la": "Dianthus caryophyllus", "typ": "Staude"}, {"la": "Dracaena braunii", "typ": "Zimmerpflanze"}, {"la": "Echinocactus grusonii", "typ": "Sukkulente"}, {"la": "Euonymus japonicus", "typ": "Strauch"}, {"la": "Euphorbia milii", "typ": "Sukkulente"}, {"la": "Euphorbia trigona", "typ": "Sukkulente"}, {"la": "Eustoma grandiflorum", "typ": "Beet-/Balkonpflanze"}, {"la": "Exacum affine", "typ": "Zimmerpflanze"}, {"la": "Fatsia japonica", "typ": "Strauch"}, {"la": "Ficus binnendijkii", "typ": "Zimmerpflanze"}, {"la": "Freesia Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Gladiolus Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Guzmania lingulata", "typ": "Zimmerpflanze"}, {"la": "Haworthia attenuata", "typ": "Sukkulente"}, {"la": "Hippeastrum Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Howea forsteriana", "typ": "Zimmerpflanze"}, {"la": "Hoya carnosa", "typ": "Kletterpflanze"}, {"la": "Hoya linearis", "typ": "Zimmerpflanze"}, {"la": "Hypoestes phyllostachya", "typ": "Zimmerpflanze"}, {"la": "Iris x hollandica", "typ": "Zwiebel/Knolle"}, {"la": "Jasminum polyanthum", "typ": "Kletterpflanze"}, {"la": "Matthiola incana", "typ": "Beet-/Balkonpflanze"}, {"la": "Muehlenbeckia complexa", "typ": "Kletterpflanze"}, {"la": "Musa acuminata", "typ": "Zimmerpflanze"}, {"la": "Paphiopedilum Cultivars", "typ": "Zimmerpflanze"}, {"la": "Passiflora caerulea", "typ": "Kletterpflanze"}, {"la": "Peperomia caperata", "typ": "Zimmerpflanze"}, {"la": "Peperomia obtusifolia", "typ": "Zimmerpflanze"}, {"la": "Philodendron erubescens", "typ": "Kletterpflanze"}, {"la": "Philodendron hederaceum", "typ": "Kletterpflanze"}, {"la": "Platycerium bifurcatum", "typ": "Gras/Farn"}, {"la": "Plectranthus scutellarioides", "typ": "Zimmerpflanze"}, {"la": "Primula obconica", "typ": "Zimmerpflanze"}, {"la": "Pteris cretica", "typ": "Gras/Farn"}, {"la": "Ranunculus asiaticus", "typ": "Zwiebel/Knolle"}, {"la": "Rhapis excelsa", "typ": "Zimmerpflanze"}, {"la": "Rhipsalis baccifera", "typ": "Sukkulente"}, {"la": "Sansevieria trifasciata", "typ": "Sukkulente"}, {"la": "Schefflera actinophylla", "typ": "Zimmerpflanze"}, {"la": "Schefflera elegantissima", "typ": "Zimmerpflanze"}, {"la": "Schlumbergera x buckleyi", "typ": "Sukkulente"}, {"la": "Selaginella apoda", "typ": "Gras/Farn"}, {"la": "Sinningia Cultivars", "typ": "Zimmerpflanze"}, {"la": "Solanum pseudocapsicum", "typ": "Zimmerpflanze"}, {"la": "Stephanotis floribunda", "typ": "Kletterpflanze"}, {"la": "Streptocarpus Cultivars", "typ": "Zimmerpflanze"}, {"la": "Syngonium podophyllum", "typ": "Kletterpflanze"}, {"la": "Tillandsia cyanea", "typ": "Zimmerpflanze"}, {"la": "Trachelium caeruleum", "typ": "Beet-/Balkonpflanze"}, {"la": "Tradescantia fluminensis", "typ": "Zimmerpflanze"}, {"la": "Vriesea splendens", "typ": "Zimmerpflanze"}, {"la": "Zamioculcas zamiifolia", "typ": "Sukkulente"}, {"la": "Zantedeschia elliottiana", "typ": "Zwiebel/Knolle"}, {"la": "Agapanthus praecox", "typ": "Staude"}, {"la": "Camellia japonica", "typ": "Strauch"}, {"la": "Cestrum elegans", "typ": "Kübelpflanze"}, {"la": "Chamaerops humilis", "typ": "Kübelpflanze"}, {"la": "Cupressus macrocarpa", "typ": "Nadelgehölz"}, {"la": "Cycas revoluta", "typ": "Kübelpflanze"}, {"la": "Hibiscus rosa-sinensis", "typ": "Kübelpflanze"}, {"la": "Lagerstroemia indica", "typ": "Kübelpflanze"}, {"la": "Phoenix canariensis", "typ": "Kübelpflanze"}, {"la": "Phormium tenax", "typ": "Staude"}, {"la": "Pittosporum tobira", "typ": "Kübelpflanze"}, {"la": "Plumbago auriculata", "typ": "Kübelpflanze"}, {"la": "Punica granatum", "typ": "Kübelpflanze"}, {"la": "Senna corymbosa", "typ": "Kübelpflanze"}, {"la": "Strelitzia reginae", "typ": "Kübelpflanze"}, {"la": "Viburnum tinus", "typ": "Strauch"}, {"la": "Washingtonia filifera", "typ": "Kübelpflanze"}, {"la": "Abutilon x hybridum", "typ": "Kübelpflanze"}, {"la": "Acorus gramineus", "typ": "Gras/Farn"}, {"la": "Asteriscus maritimus", "typ": "Beet-/Balkonpflanze"}, {"la": "Begonia Tuberhybrida-Gruppe", "typ": "Zwiebel/Knolle"}, {"la": "Calibrachoa Cultivars", "typ": "Beet-/Balkonpflanze"}, {"la": "Carex hachijoensis", "typ": "Gras/Farn"}, {"la": "Cobaea scandens", "typ": "Kletterpflanze"}, {"la": "Convolvulus sabatius", "typ": "Beet-/Balkonpflanze"}, {"la": "Cosmos bipinnatus", "typ": "Beet-/Balkonpflanze"}, {"la": "Cuphea ignea", "typ": "Beet-/Balkonpflanze"}, {"la": "Diascia Cultivars", "typ": "Beet-/Balkonpflanze"}, {"la": "Fragaria x ananassa", "typ": "Kraut/Gemüse"}, {"la": "Gentiana scabra", "typ": "Staude"}, {"la": "Hebe x andersonii", "typ": "Strauch"}, {"la": "Ipomoea tricolor", "typ": "Kletterpflanze"}, {"la": "Iresine herbstii", "typ": "Beet-/Balkonpflanze"}, {"la": "Lathyrus odoratus", "typ": "Kletterpflanze"}, {"la": "Leucophyta brownii", "typ": "Beet-/Balkonpflanze"}, {"la": "Limonium sinuatum", "typ": "Beet-/Balkonpflanze"}, {"la": "Lysimachia nummularia", "typ": "Staude"}, {"la": "Mandevilla sanderi", "typ": "Kletterpflanze"}, {"la": "Osteospermum ecklonis", "typ": "Beet-/Balkonpflanze"}, {"la": "Ricinus communis", "typ": "Beet-/Balkonpflanze"}, {"la": "Scaevola saligna", "typ": "Beet-/Balkonpflanze"}, {"la": "Sutera cordata", "typ": "Beet-/Balkonpflanze"}, {"la": "Tagetes erecta", "typ": "Beet-/Balkonpflanze"}, {"la": "Tropaeolum majus", "typ": "Beet-/Balkonpflanze"}, {"la": "Xerochrysum bracteatum", "typ": "Beet-/Balkonpflanze"}, {"la": "Allium porrum", "typ": "Kraut/Gemüse"}, {"la": "Apium graveolens", "typ": "Kraut/Gemüse"}, {"la": "Beta vulgaris", "typ": "Kraut/Gemüse"}, {"la": "Brassica oleracea", "typ": "Kraut/Gemüse"}, {"la": "Capsicum Grossum-Gruppe", "typ": "Kraut/Gemüse"}, {"la": "Cichorium endivia", "typ": "Kraut/Gemüse"}, {"la": "Cichorium intybus", "typ": "Kraut/Gemüse"}, {"la": "Cucumis sativus", "typ": "Kraut/Gemüse"}, {"la": "Cucurbita pepo", "typ": "Kraut/Gemüse"}, {"la": "Foeniculum vulgare", "typ": "Kraut/Gemüse"}, {"la": "Lactuca sativa", "typ": "Kraut/Gemüse"}, {"la": "Lycopersicon esculentum", "typ": "Kraut/Gemüse"}, {"la": "Solanum melongena", "typ": "Kraut/Gemüse"}, {"la": "Valerianella locusta", "typ": "Kraut/Gemüse"}];

/* Gratis-Modelle von Cloudflare Workers AI, das stärkste zuerst. gpt-oss-120b kennt Pflanzen am besten (mit etwas Nachdenken: effort medium). */
const FREE_MODELS = ["@cf/openai/gpt-oss-120b", "@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/meta/llama-4-scout-17b-16e-instruct"];
const filled = o => o ? Object.keys(o).filter(k => Array.isArray(o[k]) ? o[k].length : !!o[k]).length : 0;
function pickJson(t) {
  if (t && typeof t === "object" && !Array.isArray(t) && (t.la || t.de || t.unbekannt)) return t;
  t = String(t || ""); const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
}
/* Text aus den verschiedenen Antwortformen holen (response / output_text / choices) */
function textOf(r) {
  if (!r) return "";
  if (typeof r === "string") return r;
  if (r.response) return r.response;
  if (r.output_text) return r.output_text;
  if (Array.isArray(r.output)) for (const it of r.output) for (const c of (it.content || [])) if (c.type === "output_text" && c.text) return c.text;
  if (r.choices && r.choices[0] && r.choices[0].message) return r.choices[0].message.content || "";
  return "";
}
async function askClaude(env, prompt) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: env.CLAUDE_MODEL || "claude-sonnet-5-5", max_tokens: 900, messages: [{ role: "user", content: prompt }] })
  });
  if (!r.ok) throw Object.assign(new Error("Claude " + r.status), { status: r.status });
  const j = await r.json();
  return pickJson((j.content || []).map(c => c.text || "").join(""));
}
/* Antwort jedes Modells sofort streng prüfen (aiNorm). Sagt das Modell «unbekannt», wird nicht beim nächsten Modell geraten.
   Ist die Antwort leer oder unbrauchbar, kommt das nächste Modell; die vollständigste Antwort gewinnt. */
async function askFree(env, prompt, la, facts) {
  let last = null, best = null;
  for (const m of FREE_MODELS) {
    try {
      const r = m.includes("gpt-oss")
        ? await env.AI.run(m, { input: prompt, reasoning: { effort: "medium" } })
        : await env.AI.run(m, { messages: [{ role: "user", content: prompt }], max_tokens: 900, temperature: 0.1 });
      const raw = pickJson(textOf(r));
      if (raw && raw.unbekannt) return best || { unbekannt: true };
      const o = aiNorm(raw, la, facts);
      if (o && filled(o) > filled(best)) best = o;
      if (best && filled(best) >= 11) return best;
    } catch (e) { last = e; }
  }
  if (best) return best;
  if (last) throw last;
  return null;
}
/* ---- Fotos prüfen: was zeigt ein Foto? Eine Jury aus Gratis-KIs von Cloudflare (im Vergleich mit 54 von Hand beurteilten Fotos die beste Kombination):
   1) Clef (Entscheidungs-KI) gibt für Ganze Pflanze / Blatt / Blüte / anderes eine Wahrscheinlichkeit und eine Qualitätsnote.
   2) Ist Clef unsicher (unter 30 %), schaut Llama 4 Scout das Foto an. Sind sich die zwei nicht einig, entscheidet Qwen 3.8 mit (Mehrheit). ---- */
const VISION = "@cf/meta/llama-3.2-11b-vision-instruct";
const VISION2 = "@cf/meta/llama-4-scout-17b-16e-instruct";
const IMG_HOSTS = /^https:\/\/((upload|thumb)\.wikimedia\.org|bs\.plantnet\.org|inaturalist-open-data\.s3\.amazonaws\.com|static\.inaturalist\.org|api\.openverse\.org|live\.staticflickr\.com|farm\d+\.staticflickr\.com|api\.gbif\.org)\//;
const TYP_EN = {"Nadelgehölz":"a conifer (tree or shrub with needles)","Baum":"a tree","Strauch":"a shrub","Kletterpflanze":"a climbing plant","Staude":"a herbaceous perennial","Gras/Farn":"a grass or fern","Zwiebel/Knolle":"a bulb or tuber plant","Kraut/Gemüse":"a herb or vegetable","Beet-/Balkonpflanze":"a bedding or balcony plant","Kübelpflanze":"a container plant","Zimmerpflanze":"a houseplant","Sukkulente":"a succulent","Wasserpflanze":"an aquatic plant","Wildpflanze":"a wild plant"};
function b64(buf) { const b = new Uint8Array(buf); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
function qText(la, typ) {
  return wkQ(la, typ) + (TYP_EN[typ] && !WK_TN[typ] ? `\nNote: ${la} is ${TYP_EN[typ]}.` : "");
}
async function getImg(u) {
  const r = await fetch(u, { headers: { "user-agent": "Pflanzenkenntnisse-Lernseite/1.0 (Gaertner-Ausbildung)" }, cf: { cacheTtl: 86400, cacheEverything: true } });
  if (!r.ok) return null;
  const ct = (r.headers.get("content-type") || "").split(";")[0].trim();
  if (!/^image\/(jpeg|png|webp)$/.test(ct)) return null;
  const buf = await r.arrayBuffer();
  if (buf.byteLength > 1500000) return null;
  return `data:${ct};base64,${b64(buf)}`;
}
async function runAgree(env, model, input) {
  try { return await env.AI.run(model, input); }
  catch (e) {
    if (/agree|licen/i.test(String(e && e.message || e))) { await env.AI.run(model, { prompt: "agree" }); return await env.AI.run(model, input); }
    throw e;
  }
}
const CLEF = "@cf/cloudflare/clef", QWEN = "@cf/qwen/qwen3.8-27b";
const CLEF_ORG = { pflanze: "the whole plant or most of it seen from some distance (whole tree, shrub, clump, rosette, plant in pot or bed)", blatt: "close-up of leaves, needles, fronds or a leafy twig, open flowers are not the main subject", bluete: "close-up of open flowers, flower heads, flower clusters, catkins or grass plumes", anderes: "fruit, berries, seeds, mature cones, bark, roots, bulbs, closed buds only, drawing, herbarium, text, people, landscape, blurry, or no plant" };
async function clefAsk(env, la, typ, img) {
  const r = await env.AI.run(CLEF, { model: "clef", images: [img], state: "Photo from a plant picture collection. It should show the plant " + la + (typ ? " (" + typ + ")" : "") + ".",
    questions: { organ: { type: "choice", instructions: "What does this photo MAINLY show? The main subject that is in focus and fills most of the picture.", criteria: CLEF_ORG },
      quality: { type: "score", instructions: "How good is this photo for a learning card showing this plant part: sharp, well lit, typical, the subject fills the picture, no clutter, no text?", criteria: ["unusable", "poor", "fair", "good", "excellent"] } } });
  const a = (r && r.answers) || {}, o = a.organ || {};
  const k = { pflanze: "pflanze", blatt: "blatt", bluete: "bluete", anderes: "x" }[o.choice] || null;
  return { k, c: +o.confidence || 0, q: a.quality && typeof a.quality.score === "number" ? Math.round(a.quality.score * 10) / 10 : null };
}
async function strong(env, q, img) {
  const r = await runAgree(env, VISION2, { messages: [{ role: "user", content: [{ type: "text", text: q + "\nThink carefully about what fills most of the picture, then answer with the one word only." }, { type: "image_url", image_url: { url: img } }] }], max_tokens: 6, temperature: 0 });
  return wkWord(textOf(r));
}
async function qwen(env, q, img) {
  const r = await env.AI.run(QWEN, { messages: [{ role: "user", content: [{ type: "text", text: q }, { type: "image_url", image_url: { url: img } }] }], max_tokens: 700, temperature: 0, reasoning_effort: "low" });
  return wkWord(textOf(r));
}
const isLimit = e => /limit|quota|429|neuron|capacity/i.test(String(e && e.message || e));
async function judge(env, la, typ, img) {
  const C = await clefAsk(env, la, typ, img);
  let res = C.k, n = 1;
  if (!C.k || C.c < 0.3) {
    const q = qText(la, typ);
    let S = null; try { S = await strong(env, q, img); n++; } catch (e) { if (isLimit(e) && !C.k) throw e; }
    if (S && S !== C.k) {
      let Q = null; try { Q = await qwen(env, q, img); n++; } catch (e) { if (isLimit(e) && !C.k) throw e; }
      const v = [C.k, S, Q].filter(Boolean); res = v.find(x => v.filter(y => y === x).length >= 2) || C.k || S;
    }
  }
  return { k: res, q: C.q, n };
}
/* ---- «Stimmt etwas nicht?»: eine Angabe prüfen. Mit Claude-Schlüssel Claude, sonst das stärkste Gratis-Modell mit gründlichem Nachdenken ---- */
function pickObj(t) {
  if (t && typeof t === "object" && !Array.isArray(t)) return t.urteil ? t : null;
  t = String(t || ""); const a = t.indexOf("{"), b = t.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(t.slice(a, b + 1)); } catch (e) { return null; }
}
async function pruefen(req, env) {
  let b = {}; try { b = await req.json(); } catch (e) {}
  const la = String(b.la || "").trim(), f = String(b.feld || "");
  if (la.length < 3 || la.length > 80 || !/^[\p{L}\d .'’‘"×x()\-]+$/u.test(la) || !Object.prototype.hasOwnProperty.call(CHK_F, f)) return new Response("Ungültig", { status: 400 });
  const st = b.steck && typeof b.steck === "object" && !Array.isArray(b.steck) ? b.steck : {}, p = { la };
  for (const k of Object.keys(CHK_F)) {
    if (k === "la") continue; const v = st[k];
    if (typeof v === "string") p[k] = v.slice(0, 300);
    else if (Array.isArray(v)) p[k] = v.slice(0, 12).map(x => typeof x === "number" ? x : String(x).slice(0, 60));
  }
  const hint = String(b.hinweis || "").replace(/[\u0000-\u001f]+/g, " ").slice(0, 300);
  try {
    const facts = await aiFacts(la).catch(() => null);
    const prompt = CHK_PROMPT(p, f, hint, facts);
    let o = null;
    if (env.ANTHROPIC_API_KEY) { try { o = chkNorm(await askClaude(env, prompt), f, p, facts); } catch (e) { o = null; } }
    let last = null;
    if (!o) for (const m of FREE_MODELS.slice(0, 2)) {
      try {
        const r = m.includes("gpt-oss")
          ? await env.AI.run(m, { input: prompt, reasoning: { effort: "high" } })
          : await env.AI.run(m, { messages: [{ role: "user", content: prompt }], max_tokens: 700, temperature: 0.1 });
        o = chkNorm(pickObj(textOf(r)), f, p, facts); if (o) break;
      } catch (e) { last = e; }
    }
    if (!o && last) throw last;
    return Response.json(o || { urteil: "unsicher", vorschlag: null, has: false, grund: "" }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    const m = String(e && e.message || e);
    return new Response(m.slice(0, 200), { status: /limit|quota|429|neuron/i.test(m) ? 429 : 502 });
  }
}
/* ---- Karteikarten: unter 2–3 geprüften Fotos das beste für eine gedruckte Lernkarte wählen.
   Jedes Foto bekommt von Clef eine Note; das Foto-Gedächtnis merkt sie für alle Seiten und Geräte. ---- */
const KK_ORG = { pflanze: "the whole plant (habit)", blatt: "the leaves", bluete: "the flowers" };
async function rate(env, la, k, img) {
  const r = await env.AI.run(CLEF, { model: "clef", images: [img], state: "Photo for a printed learning flashcard. It should show " + KK_ORG[k] + " of the plant " + la + ".",
    questions: { fit: { type: "score", instructions: "How well does this photo serve on a printed learning flashcard to show " + KK_ORG[k] + " of " + la + ": it really shows this plant part clearly and typically, sharp, well lit, the subject fills the picture, little clutter, no text, no people?", criteria: ["unusable", "poor", "fair", "good", "excellent"] } } });
  const f = r && r.answers && r.answers.fit; return f && typeof f.score === "number" ? Math.round(f.score * 100) / 100 : null;
}
/* ---- Foto-Gedächtnis (Durable Object mit SQLite): jedes Foto nur einmal prüfen – für alle Seiten, Geräte und Leute.
   Neue Fotos prüft die Cloudflare-Jury; ist deren Tageskontingent leer, Groq (gleiches Qwen-Modell wie in der Jury);
   sonst kommen sie in die Warteschlange für die Nachtschicht. ---- */
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions", GROQ_MODEL = "qwen/qwen3.8-27b", URTEIL_V = 5;
const istTagesLimit = e => /4006|daily|neuron/i.test(String(e && e.message || e));
const istKurzLimit = e => /\b429\b|capacity|3040|rate.?limit|too many requests/i.test(String(e && e.message || e));
async function groqJudge(env, la, typ, img) {
  const body = { model: GROQ_MODEL, messages: [{ role: "user", content: [{ type: "text", text: qText(la, typ) }, { type: "image_url", image_url: { url: img } }] }], temperature: 0, max_completion_tokens: 20, reasoning_effort: "none", reasoning_format: "hidden" };
  const send = b => fetch(GROQ_URL, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + env.GROQ_API_KEY }, body: JSON.stringify(b) });
  let r = await send(body);
  if (r.status === 400) {
    const t = await r.text();
    if (!/reasoning/i.test(t)) throw new Error("Groq 400 " + t.slice(0, 120));
    const { reasoning_effort, reasoning_format, ...rest } = body; r = await send(rest);
  }
  if (r.status === 429) {
    const t = await r.text(); let ms = Math.max(60e3, (+r.headers.get("retry-after") || 0) * 1000);
    if (/per day|\bTPD\b|\bRPD\b/i.test(t)) ms = Math.max(ms, 36e5);
    throw Object.assign(new Error("Groq 429"), { pauseMs: Math.min(ms, 216e5) });
  }
  if (r.status === 401 || r.status === 403) throw Object.assign(new Error("Groq " + r.status), { pauseMs: 36e5 });
  if (r.status === 404 || r.status === 410) throw Object.assign(new Error("Groq " + r.status), { pauseMs: 216e5 }); // Modell weg: 6 Std.
  if (!r.ok) throw new Error("Groq " + r.status);
  const j = await r.json(), c = j && j.choices && j.choices[0] && j.choices[0].message;
  return wkWord(String(c && c.content || "").replace(/<think>[\s\S]*?<\/think>/gi, " "));
}
export class FotoGedaechtnis extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql; this.laufend = new Map(); this.MAX_OFFEN = 3000; this.MAX_NEU_TAG = 2000;
    for (const q of ["CREATE TABLE IF NOT EXISTS foto(u TEXT PRIMARY KEY, k TEXT, q REAL, von TEXT, v INTEGER, t INTEGER)",
      "CREATE TABLE IF NOT EXISTS offen(u TEXT PRIMARY KEY, la TEXT, typ TEXT, prio INTEGER, n INTEGER DEFAULT 0, t INTEGER)",
      "CREATE INDEX IF NOT EXISTS offen_prio ON offen(prio, t)",
      "CREATE TABLE IF NOT EXISTS pflanze(la TEXT PRIMARY KEY, n INTEGER DEFAULT 0, fertig INTEGER DEFAULT 0, t INTEGER, vt INTEGER)",
      "CREATE TABLE IF NOT EXISTS wahl(k TEXT, u TEXT, s REAL, t INTEGER, PRIMARY KEY(k, u))",
      "CREATE TABLE IF NOT EXISTS stand(name TEXT PRIMARY KEY, wert TEXT)"]) this.sql.exec(q);
  }
  jetzt() { return Date.now(); }
  heute() { return new Date(this.jetzt()).toISOString().slice(0, 10); }
  wert(name) { const r = this.sql.exec("SELECT wert FROM stand WHERE name=?", name).toArray(); return r.length ? r[0].wert : null; }
  setze(name, v) { this.sql.exec("INSERT INTO stand(name, wert) VALUES(?, ?) ON CONFLICT(name) DO UPDATE SET wert=excluded.wert", name, String(v)); }
  zaehler() { let z = null; try { z = JSON.parse(this.wert("heute") || "null"); } catch (e) {} return z && z.d === this.heute() ? z : { d: this.heute(), cf: 0, groq: 0, nacht: 0, neuOffen: 0 }; }
  zaehle(k, n = 1) { const z = this.zaehler(); z[k] = (z[k] || 0) + n; this.setze("heute", JSON.stringify(z)); }
  cfZu() { return this.wert("cf_leer") === this.heute() || +(this.wert("cf_pause") || 0) > this.jetzt(); }
  groqZu() { return !this.env.GROQ_API_KEY || +(this.wert("groq_pause") || 0) > this.jetzt(); }
  lies(urls) {
    const m = new Map();
    for (let i = 0; i < urls.length; i += 90) {
      const part = urls.slice(i, i + 90);
      if (part.length) for (const r of this.sql.exec(`SELECT u, k, q FROM foto WHERE u IN (${part.map(() => "?").join(",")})`, ...part)) m.set(r.u, r);
    }
    return m;
  }
  merke(u, r) {
    this.sql.exec("INSERT INTO foto(u, k, q, von, v, t) VALUES(?, ?, ?, ?, ?, ?) ON CONFLICT(u) DO UPDATE SET k=excluded.k, q=excluded.q, von=excluded.von, v=excluded.v, t=excluded.t",
      u, r.k || null, r.q == null ? null : r.q, r.von, URTEIL_V, this.jetzt());
    const weg = this.sql.exec("DELETE FROM offen WHERE u=? RETURNING u", u).toArray().length;
    if (weg && this.nOffen != null) this.nOffen -= weg;
  }
  vormerken(u, la, typ, prio) {
    const da = this.sql.exec("SELECT prio FROM offen WHERE u=?", u).toArray();
    if (da.length) { if (prio < da[0].prio) this.sql.exec("UPDATE offen SET prio=?, la=?, typ=? WHERE u=?", prio, la, typ, u); return true; }
    if (this.anzahlOffen() >= this.MAX_OFFEN) return false;
    if (prio === 0) { if (this.zaehler().neuOffen >= this.MAX_NEU_TAG) return false; this.zaehle("neuOffen"); }
    this.sql.exec("INSERT INTO offen(u, la, typ, prio, n, t) VALUES(?, ?, ?, ?, 0, ?)", u, la, typ, prio, this.jetzt());
    this.nOffen++;
    return true;
  }
  /* Ein Foto beurteilen: Cloudflare-Jury, sonst Groq; null = kein Kontingent frei */
  async urteil(la, typ, img) {
    if (!this.cfZu()) {
      try { const r = await judge(this.env, la, typ, img); this.zaehle("cf"); return { k: r.k || null, q: r.q, von: "cf", n: r.n }; }
      catch (e) { if (istTagesLimit(e)) this.setze("cf_leer", this.heute()); else if (istKurzLimit(e)) this.setze("cf_pause", this.jetzt() + 5 * 60e3); else throw e; }
    }
    if (!this.groqZu()) {
      try { const k = await groqJudge(this.env, la, typ, img); this.zaehle("groq"); return { k: k || null, q: null, von: "groq", n: 1 }; }
      catch (e) { if (e && e.pauseMs) this.setze("groq_pause", this.jetzt() + e.pauseMs); else throw e; }
    }
    return null;
  }
  /* gleiche URL gleichzeitig nur einmal prüfen */
  async beurteile(u, la, typ, prio) {
    if (this.laufend.has(u)) return this.laufend.get(u);
    const p = (async () => {
      let img = null; try { img = await getImg(u); } catch (e) {}
      if (!img) return { fehlt: true };
      let r; try { r = await this.urteil(la, typ, img); } catch (e) { return { fehler: true }; }
      if (!r) return { offen: this.vormerken(u, la, typ, prio) };
      this.merke(u, r); return r;
    })();
    this.laufend.set(u, p);
    try { return await p; } finally { this.laufend.delete(u); }
  }
  async pruefen(b) {
    const la = String(b && b.la || "").trim().slice(0, 80), typ = String(b && b.typ || "").slice(0, 40);
    const list = Array.isArray(b && b.u) ? b.u.slice(0, 12).map(String) : [];
    const k = new Array(list.length).fill(null), q = new Array(list.length).fill(null);
    if (la.length < 3 || !list.length) return { k, q, n2: 0, hit: 0, offen: 0 };
    const gut = [...new Set(list.filter(u => IMG_HOSTS.test(u)))], mem = this.lies(gut), res = new Map();
    let hit = 0, n2 = 0, offen = 0;
    const neu = gut.filter(u => !mem.has(u));
    for (let i = 0; i < neu.length; i += 5) await Promise.all(neu.slice(i, i + 5).map(async u => { const r = await this.beurteile(u, la, typ, 0); res.set(u, r); if (r && r.n) n2 += r.n - 1; }));
    list.forEach((u, i) => {
      if (!IMG_HOSTS.test(u)) return;
      const m = mem.get(u); if (m) { k[i] = m.k; q[i] = m.q; hit++; return; }
      const r = res.get(u); if (!r) return;
      if (r.offen) { offen++; return; }
      if (r.von) { k[i] = r.k || null; q[i] = r.q == null ? null : r.q; }
    });
    return { k, q, n2, hit, offen };
  }
  async holen(urls) {
    const list = Array.isArray(urls) ? urls.slice(0, 40).map(String) : [], m = this.lies(list);
    return { k: list.map(u => m.has(u) ? m.get(u).k : null), q: list.map(u => m.has(u) ? m.get(u).q : null) };
  }
  /* Karteikarten: unter 2–3 Fotos das beste wählen (Clef-Note), Noten gemerkt */
  async waehlen(b) {
    const la = String(b && b.la || "").trim().slice(0, 80), items = Array.isArray(b && b.items) ? b.items.slice(0, 3) : [];
    if (la.length < 3 || !items.length) return { b: [], s: [] };
    let limit = false, rated = 0; const S = [];
    const best = await Promise.all(items.map(async (it, ii) => {
      const k = it && Object.prototype.hasOwnProperty.call(KK_ORG, it.k) ? it.k : null;
      const us = Array.isArray(it && it.u) ? it.u.slice(0, 3).map(String) : [];
      if (!k || us.length < 2) { S[ii] = []; return 0; }
      const sc = await Promise.all(us.map(async u => {
        if (!IMG_HOSTS.test(u)) return 0;
        const m = this.sql.exec("SELECT s FROM wahl WHERE k=? AND u=?", k, u).toArray();
        if (m.length) { rated++; return m[0].s; }
        if (this.cfZu()) { limit = true; return 0; }
        let img = null; try { img = await getImg(u); } catch (e) {}
        if (!img) return 0;
        try {
          const v = await rate(this.env, la, k, img);
          if (v != null) { rated++; this.sql.exec("INSERT OR REPLACE INTO wahl(k, u, s, t) VALUES(?, ?, ?, ?)", k, u, v, this.jetzt()); this.zaehle("cf"); return v; }
        } catch (e) {
          if (istTagesLimit(e)) { this.setze("cf_leer", this.heute()); limit = true; }
          else if (istKurzLimit(e)) { this.setze("cf_pause", this.jetzt() + 5 * 60e3); limit = true; }
        }
        return 0;
      }));
      S[ii] = sc; let bi = 0; sc.forEach((v, i) => { if (v > sc[bi]) bi = i; }); return bi;
    }));
    if (limit && !rated) return { limit: true };
    return { b: best, s: S };
  }
  /* Gratis-Grenze: 5 Mio. gelesene Zeilen pro Tag, und COUNT(*) liest jede Zeile. Darum nur einmal zählen und dann mitführen. */
  anzahlOffen() { if (this.nOffen == null) this.nOffen = this.sql.exec("SELECT COUNT(*) AS n FROM offen").one().n; return this.nOffen; }
  /* Versuch zählen (nach 3 Fehlversuchen 7 Tage Pause) */
  versuch(la) {
    const now = this.jetzt();
    this.sql.exec("INSERT INTO pflanze(la, n, fertig, t, vt) VALUES(?, 1, 0, 0, ?) ON CONFLICT(la) DO UPDATE SET n=CASE WHEN vt < ? THEN 1 ELSE n+1 END, vt=excluded.vt", la, now, now - 7 * 864e5);
  }
  /* Was soll der Cron jetzt tun? Vorrang: prüfen (wenn genug offen) > neue Pflanze suchen > Rest prüfen > alte Pflanze wieder prüfen (nach 30 Tagen) */
  async arbeit(nacht) {
    const now = this.jetzt(), frei = !this.cfZu() || !this.groqZu(), offen = this.anzahlOffen();
    if (nacht && frei && offen >= 8) return { art: "pruefen" };
    const P = new Map(this.sql.exec("SELECT la, n, fertig, t, vt FROM pflanze").toArray().map(r => [r.la, r]));
    const geht = r => r.n < 3 || r.vt < now - 7 * 864e5;
    if (offen < this.MAX_OFFEN) {
      const neu = LISTE.find(p => { const r = P.get(p.la); return !r || (!r.fertig && geht(r)); });
      if (neu) { this.versuch(neu.la); return { art: "suchen", la: neu.la, typ: neu.typ, wieder: false }; }
    }
    if (!nacht || !frei) return { art: "ruhe" };
    if (offen > 0) return { art: "pruefen" };
    const alt = this.sql.exec("SELECT la, n, vt FROM pflanze WHERE fertig=1 AND t < ? ORDER BY t", now - 30 * 864e5).toArray().find(geht);
    if (!alt) return { art: "ruhe" };
    const p = LISTE.find(x => x.la === alt.la) || { la: alt.la, typ: "" };
    this.versuch(p.la);
    return { art: "suchen", la: p.la, typ: p.typ, wieder: true };
  }
  /* Kandidaten einer nachgeschlagenen Pflanze vormerken (neu: nur unbekannte, Vorrang 1; wieder: alle, Vorrang 2) */
  async vormerkenPflanze(la, typ, cand, wieder) {
    la = String(la || "").slice(0, 80); typ = String(typ || "").slice(0, 40);
    const us = [...new Set((Array.isArray(cand) ? cand : []).map(x => String(x && x.u || "")).filter(u => IMG_HOSTS.test(u)))];
    const mem = wieder ? new Map() : this.lies(us);
    let neu = 0;
    for (const u of us) if (!mem.has(u) && this.vormerken(u, la, typ, wieder ? 2 : 1)) neu++;
    const now = this.jetzt();
    this.sql.exec("INSERT INTO pflanze(la, n, fertig, t, vt) VALUES(?, 0, 1, ?, ?) ON CONFLICT(la) DO UPDATE SET n=0, fertig=1, t=excluded.t, vt=excluded.vt", la, now, now);
    return { neu };
  }
  /* Nacht: bis 4 Fotos aus der Warteschlange prüfen; Bild 3-mal nicht ladbar oder Fehler → «unklar» */
  async schicht() {
    if (this.cfZu() && this.groqZu()) return { geprueft: 0, offen: this.anzahlOffen(), ruhe: true };
    const rows = this.sql.exec("SELECT u, la, typ, n FROM offen ORDER BY prio, t LIMIT 4").toArray();
    let geprueft = 0;
    await Promise.all(rows.map(async r => {
      if (this.laufend.has(r.u)) return;
      const p = (async () => {
        const fehl = () => { if (r.n + 1 >= 3) this.merke(r.u, { k: null, q: null, von: "unklar" }); else this.sql.exec("UPDATE offen SET n=n+1 WHERE u=?", r.u); };
        let img = null; try { img = await getImg(r.u); } catch (e) {}
        if (!img) { fehl(); return null; }
        let x = null; try { x = await this.urteil(r.la, r.typ, img); } catch (e) { fehl(); return null; }
        if (x) { this.merke(r.u, x); geprueft++; this.zaehle("nacht"); }
        return x;
      })();
      this.laufend.set(r.u, p);
      try { await p; } finally { this.laufend.delete(r.u); }
    }));
    return { geprueft, offen: this.anzahlOffen() };
  }
  async stand() {
    /* öffentlich erreichbar: die teuren Zählungen höchstens jede Minute und 50-mal pro Tag (Gratis-Grenze), sonst die letzten Zahlen */
    const now = this.jetzt();
    let t = this.standZuletzt;
    if (!t || (now - t.zeit >= 60e3 && !(this.zaehler().stand >= 50))) {
      this.zaehle("stand");
      const c = q => this.sql.exec(q).one().n, f = this.sql.exec("SELECT COUNT(k) AS a, COUNT(*) AS b FROM foto").one();
      /* fertig = nachgeschlagen; wartend = davon Pflanzen, deren Fotos noch auf die KI warten */
      t = this.standZuletzt = { zeit: now, fotos: f.a, unklar: f.b - f.a, fertig: c("SELECT COUNT(*) AS n FROM pflanze WHERE fertig=1"),
        wartend: c("SELECT COUNT(*) AS n FROM pflanze WHERE fertig=1 AND la IN (SELECT la FROM offen)") };
    }
    return { zeit: t.zeit, fotos: t.fotos, unklar: t.unklar, offen: this.anzahlOffen(),
      pflanzen: { fertig: t.fertig, wartend: t.wartend, total: typeof LISTE === "undefined" ? 0 : LISTE.length },
      heute: this.zaehler(), cfLeer: this.wert("cf_leer") === this.heute(), cfPause: +(this.wert("cf_pause") || 0), groqPause: +(this.wert("groq_pause") || 0), groqSchluessel: !!this.env.GROQ_API_KEY };
  }
}
/* Stand-Seite für den Browser: dieselben Zahlen wie das JSON, im Look der Lernseite, ohne Skript.
   Herzstück ist die Anzuchtplatte: ein Topf pro Pflanze (Erde = noch nicht dran, Keimling = Fotos warten, Pflanze = fertig geprüft). */
const STAND_CSS = `:root{--bg:#edf2ee;--ink:#15271e;--mute:#52625a;--line:#cfd9d2;--accent:#2a6849;--part:#7a5a00;--warn:#9d3f1b;--schale:#1f2a24;--erde:#5b4636;--spross:#93d9ad;--display:"Newsreader",Georgia,"Times New Roman",serif;--body:"Figtree",system-ui,-apple-system,"Segoe UI",sans-serif}
@media (prefers-color-scheme:dark){:root{--bg:#111b15;--ink:#e5eee7;--mute:#9bafa2;--line:#2b3f33;--accent:#7ccfa2;--part:#e9c46a;--warn:#f1a47f}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:400 1rem/1.55 var(--body)}
main{max-width:38rem;margin:0 auto;padding:20px max(18px,env(safe-area-inset-right)) 56px max(18px,env(safe-area-inset-left))}
a{color:var(--accent);text-underline-offset:3px}a:focus-visible{outline:3px solid var(--accent);outline-offset:3px;border-radius:2px}
h1{font:500 2.5rem/1.05 var(--display);margin:22px 0 10px;letter-spacing:-.01em}
.intro{color:var(--mute);margin:0 0 32px}
.satz{font:500 1.65rem/1.2 var(--display);margin:0;text-wrap:balance}.unter{color:var(--mute);margin:6px 0 0}
.schale{display:grid;grid-template-columns:repeat(24,1fr);gap:2px;margin-top:16px;padding:8px;background:var(--schale);border-radius:10px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.07)}
.schale i,.legende i{aspect-ratio:1;border-radius:2px;background:var(--erde)}
.schale b{aspect-ratio:1;border-radius:2px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.09)}.schale .d{display:none}
.schale .w,.legende .w{background:radial-gradient(circle,var(--spross) 0 24%,transparent 29%),var(--erde)}
.schale .f,.legende .f{background:radial-gradient(circle,var(--spross) 0 55%,transparent 60%),var(--erde)}
.legende{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px 20px;font-size:.92rem}
.legende li{display:flex;align-items:center;gap:8px}.legende i{display:block;width:18px;border-radius:4px;box-shadow:0 0 0 2px var(--schale)}
h2{font:500 1.35rem/1.2 var(--display);margin:40px 0 8px}
dl{margin:0}dl div{display:flex;align-items:baseline;gap:8px;padding:5px 0}dd{margin:0;font-weight:600;font-variant-numeric:tabular-nums}
.werte dt{flex:1;display:flex;align-items:baseline;gap:8px;min-width:0}
.werte dt::after{content:"";flex:1;border-bottom:2px dotted var(--line);transform:translateY(-.3em)}
.ki div{display:grid;gap:4px;padding:8px 0}.ki dt small{display:block;color:var(--mute);font-size:.85rem}
.ki dd{display:flex;align-items:flex-start;gap:8px}.ki dd::before{content:"";width:10px;height:10px;border-radius:50%;flex:none;margin-top:.45em}
.an::before{background:var(--accent)}.pause::before{background:var(--part)}.aus::before{background:var(--warn)}.leer::before{box-shadow:inset 0 0 0 2px var(--mute)}
.plan{list-style:none;margin:0;padding:0}.plan li{display:grid;grid-template-columns:7.2rem 1fr;gap:2px 14px;padding:6px 0}
.zeit{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.jetzt{grid-column:2;display:flex;align-items:center;gap:6px;color:var(--accent);font-weight:600;font-size:.9rem}
.jetzt::before{content:"";width:8px;height:8px;border-radius:50%;background:currentColor}
.klein{color:var(--mute);font-size:.92rem;margin:10px 0 0}.stand{margin:44px 0 0;color:var(--mute);font-size:.92rem}.stand a{white-space:nowrap}
@media (min-width:560px){h1{font-size:2.9rem}.schale{grid-template-columns:repeat(36,1fr);gap:3px;padding:10px}.schale .m{display:none}.schale .d{display:block}
.ki div{grid-template-columns:1fr auto;gap:16px;align-items:start}.ki dd{max-width:20rem}}`;
const STAND_KOPF = { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", vary: "accept", "x-content-type-options": "nosniff",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" };
function standSeite(s, jetzt) {
  s = s || {};
  const z = x => Number.isFinite(+x) ? Math.max(0, Math.floor(+x)) : 0, nf = n => n.toLocaleString("de-CH"), ein = (n, a, b) => n === 1 ? a : b;
  const P = s.pflanzen || {}, H = s.heute || {}, D = 36e5, d0 = jetzt - jetzt % (24 * D), h = new Date(jetzt).getUTCHours();
  const fmt = o => ms => new Intl.DateTimeFormat("de-CH", { timeZone: "Europe/Zurich", ...o }).format(ms);
  const U = "\u00a0Uhr", uhr = fmt({ hour: "2-digit", minute: "2-digit" }), tag = fmt({ weekday: "long", day: "numeric", month: "long" }), datum = fmt({ day: "numeric", month: "numeric" });
  const total = z(P.total), nach = Math.min(z(P.fertig), total), wartend = Math.min(z(P.wartend), nach), fertig = nach - wartend, rest = total - nach;
  const satz = !total ? "Die Pflanzenliste fehlt noch." : fertig === total ? `Alle ${nf(total)} Pflanzen sind fertig geprüft.` : `${nf(fertig)} von ${nf(total)} Pflanzen ${ein(fertig, "ist", "sind")} fertig geprüft.`;
  const topf = (n, c) => (c ? `<i class="${c}"></i>` : "<i></i>").repeat(n), mulde = (n, c) => (c ? `<b class="${c}"></b>` : "<b></b>").repeat(n);
  /* leere Mulden füllen die letzte Reihe, damit die Platte ein Rechteck bleibt (Handy 24, PC 36 Töpfe pro Reihe) */
  const pm = (24 - total % 24) % 24, pd = (36 - total % 36) % 36, mulden = mulde(Math.min(pm, pd), "") + (pm > pd ? mulde(pm - pd, "m") : mulde(pd - pm, "d"));
  const cf = s.cfLeer ? ["aus", `Tageslimit erreicht, wieder frei ab ${uhr(d0 + 24 * D)}${U}`] : z(s.cfPause) > jetzt ? ["pause", `kurze Pause bis ${uhr(z(s.cfPause))}${U}`] : ["an", "bereit"];
  const gq = !s.groqSchluessel ? ["leer", "kein Schlüssel eingetragen"] : z(s.groqPause) > jetzt ? ["pause", `Pause bis ${uhr(z(s.groqPause))}${U}`] : ["an", "bereit"];
  const wert = (k, v) => `<div><dt>${k}</dt><dd>${nf(v)}</dd></div>`, ki = (k, u, [c, t]) => `<div><dt>${k}<small>${u}</small></dt><dd class="${c}">${t}</dd></div>`;
  const plan = (zeit, text, an) => `<li><span class="zeit">${zeit}</span><span>${text}</span>${an ? '<span class="jetzt">läuft gerade</span>' : ""}</li>`;
  const seit = (datum(d0) === datum(jetzt) ? "" : "gestern, ") + uhr(d0);
  return `<!doctype html><html lang="de-CH"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#edf2ee" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#111b15" media="(prefers-color-scheme: dark)"><meta name="robots" content="noindex">
<title>Fotoprüfung: Stand</title><link rel="icon" href="/favicon.svg"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600&family=Newsreader:wght@500&display=swap"><style>${STAND_CSS}</style></head>
<body><main><a href="/">Zur Lernseite</a><h1>Fotoprüfung</h1>
<p class="intro">Die KI schaut sich die Fotos aus dem Internet an und sortiert sie nach ganzer Pflanze, Blatt und Blüte. Falsche Fotos fliegen raus. Öffnest du eine Pflanze, kommen ihre Fotos sofort dran.</p>
<p class="satz">${satz}</p>${wartend ? `<p class="unter">Bei ${nf(wartend)} ${ein(wartend, "Pflanze", "Pflanzen")} warten noch Fotos auf die KI.</p>` : ""}
${total ? `<div class="schale" aria-hidden="true">${topf(fertig, "f")}${topf(wartend, "w")}${topf(rest, "")}${mulden}</div>
<ul class="legende"><li><i class="f"></i>${nf(fertig)} fertig geprüft</li><li><i class="w"></i>${nf(wartend)} mit wartenden Fotos</li><li><i></i>${nf(rest)} noch nicht dran</li></ul>` : ""}
<h2>Fotos</h2><dl class="werte">${wert("brauchbar", z(s.fotos))}${wert("aussortiert", z(s.unklar))}${wert("warten auf die KI", z(s.offen))}${wert(`angeschaut seit ${seit}${U}`, z(H.cf) + z(H.groq))}${wert("davon in der Nachtschicht", z(H.nacht))}</dl>
<h2>KI</h2><dl class="ki">${ki("Cloudflare", "gratis, mit Tageslimit", cf)}${ki("Groq", "Reserve, wenn Cloudflare am Limit ist", gq)}</dl>
<h2>Zeitplan</h2><ol class="plan">${plan(`${uhr(d0 + 5 * D)}–${uhr(d0 + 19.75 * D)}`, "Alle 15 Minuten wird die nächste Pflanze nachgeschlagen.", h >= 5 && h < 20)}${plan(`${uhr(d0 + 20 * D)}–${uhr(d0 + 24 * D)}`, "Nachtschicht: Die KI prüft die wartenden Fotos.", h >= 20)}${plan(uhr(d0 + 24 * D), "Das Tageslimit der KI beginnt neu.", false)}</ol>
<p class="klein">Jede Pflanze wird nach 30 Tagen nochmals nachgeschlagen und geprüft.</p>
<p class="stand">Stand: ${tag(z(s.zeit) || jetzt)}, ${uhr(z(s.zeit) || jetzt)}${U}. <a href="">Neu laden</a></p></main></body></html>`;
}
/* Foto-Endpunkte: alles läuft im Foto-Gedächtnis (eine Instanz für alle Seiten) */
async function fotosApi(env, was, req, seite) {
  if (!env.FOTOS) return new Response("Foto-Gedächtnis fehlt", { status: 502 });
  let body = {}; if (req) { try { body = await req.json(); } catch (e) {} }
  try {
    const st = env.FOTOS.get(env.FOTOS.idFromName("alle"));
    const r = was === "pruefen" ? await st.pruefen(body) : was === "waehlen" ? await st.waehlen(body) : await st.stand();
    if (r && r.limit) return new Response("Tageslimit", { status: 429 });
    if (seite) return new Response(standSeite(r, Date.now()), { headers: STAND_KOPF });
    return Response.json(r, { headers: { "cache-control": "no-store" } });
  } catch (e) { return new Response("Foto-Gedächtnis: " + String(e && e.message || e).slice(0, 120), { status: 502 }); }
}
export default {
  /* Cron: tagsüber nur nachschlagen (kostet keine KI), nachts (20–24 Uhr UTC) Restkontingent für die Warteschlange */
  async scheduled(controller, env, ctx) {
    if (!env.FOTOS || !LISTE.length) return;
    const st = env.FOTOS.get(env.FOTOS.idFromName("alle"));
    const a = await st.arbeit(controller.cron === "* 20-23 * * *");
    if (a.art === "suchen") {
      let c = null; try { c = await wkCands(a.la); } catch (e) {}
      if (c && c.cand.length) await st.vormerkenPflanze(a.la, a.typ, c.cand.map(x => ({ u: x.u })), a.wieder);
    } else if (a.art === "pruefen") await st.schicht();
  },
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    /* Herkunft prüfen: andere Webseiten dürfen die KI nicht brauchen. Ausnahme: die Stand-Seite (nur Zahlen, auch per Link aus dem Chat) */
    if (url.pathname.startsWith("/api/") && !(req.method === "GET" && url.pathname === "/api/fotos-stand")) {
      const o = req.headers.get("origin");
      if ((o && o !== url.origin) || req.headers.get("sec-fetch-site") === "cross-site") return new Response("Nicht erlaubt", { status: 403 });
    }
    if (url.pathname === "/api/fotos-pruefen" && req.method === "POST") return fotosApi(env, "pruefen", req);
    /* Stand: Browser bekommt die Seite, Programme JSON (?json erzwingt JSON) */
    if (url.pathname === "/api/fotos-stand" && req.method === "GET") return fotosApi(env, "stand", null, !url.searchParams.has("json") && /text\/html/i.test(req.headers.get("accept") || ""));
    if (url.pathname === "/api/pruefen" && req.method === "POST") return pruefen(req, env);
    if (url.pathname === "/api/fotos-waehlen" && req.method === "POST") return fotosApi(env, "waehlen", req);
    if (url.pathname !== "/api/angaben") return env.ASSETS.fetch(req);
    if (req.method !== "POST") return new Response("Nur POST", { status: 405 });
    let la = "";
    try { la = String((await req.json()).la || "").trim(); } catch (e) {}
    if (la.length < 3 || la.length > 80 || !/^[\p{L} .'’×x()\-]+$/u.test(la)) return Response.json({ unbekannt: true }, { status: 400 });
    try {
      /* Name zuerst bei GBIF prüfen: unbekannter Name → nichts erfinden */
      const facts = await aiFacts(la).catch(() => null);
      if (facts && facts.none) return Response.json({ unbekannt: true }, { headers: { "cache-control": "no-store" } });
      const prompt = AI_PROMPT(la, facts);
      let o = null;
      if (env.ANTHROPIC_API_KEY) { try { o = aiNorm(await askClaude(env, prompt), la, facts); } catch (e) { o = null; } }
      if (!o) o = await askFree(env, prompt, la, facts);
      return Response.json(o || { unbekannt: true }, { headers: { "cache-control": "no-store" } });
    } catch (e) {
      const m = String(e && e.message || e);
      return new Response(m.slice(0, 200), { status: /limit|quota|429|neuron/i.test(m) ? 429 : 502 });
    }
  }
};
