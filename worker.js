import { DurableObject } from "cloudflare:workers";
const SEITE = "josua";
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
- "erk": 2–3 sichere Erkennungsmerkmale, die man an der lebenden Pflanze sieht oder riecht (Blatt, Blüte, Rinde, Frucht, Geruch), mit «; » getrennt, höchstens 150 Zeichen, ohne den Pflanzennamen
Beispiel für Abies alba: {"la":"Abies alba","de":"Weisstanne","syn":["Edeltanne","Tanne"],"fam":"Pinaceae (Kieferngewächse)","typ":"Nadelgehölz","tags":[],"hoehe":"30–50 m × 6–10 m","farben":["gruen"],"bluete":[5,5],"laub":"Immergrün, Nadeln unterseits mit 2 weissen Streifen","st":"HA","boden":"Frisch, tiefgründig, lehmig, kalkarm bis neutral","verw":"Forstbaum, Solitär in Parks","bes":"Zapfen aufrecht, zerfallen am Baum; Herzwurzler, sturmfest","erk":"Nadeln flach und weich, unten 2 weisse Streifen; Zapfen stehen aufrecht; glatte, hellgraue Rinde"}
Beispiel für Helleborus niger: {"la":"Helleborus niger","de":"Christrose","syn":["Schneerose"],"fam":"Ranunculaceae (Hahnenfussgewächse)","typ":"Staude","tags":["Grabbepflanzung"],"hoehe":"20–30 cm × 30–40 cm","farben":["weiss","rosa"],"bluete":[12,3],"laub":"Wintergrün, ledrig, fussförmig geteilt","st":"HA","boden":"Frisch, humos, kalkhaltig, durchlässig","verw":"Gehölzrand, Schattenbeet, Gräber","bes":"Giftig (alle Teile); blüht im Winter; ungern verpflanzt","erk":"Grosse, weisse Schalenblüten von Dezember bis März; ledrige, dunkelgrüne, tief geteilte Blätter am Boden"}`;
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
  const out={la:t(o.la,80),de:t(o.de,80),syn:[],fam:"",typ:"",tags:[],hoehe:"",farben:[],bluete:null,laub:t(o.laub),st:"",boden:t(o.boden),verw:segs(o.verw,200),bes:segs(o.bes,2000),erk:segs(o.erk,240)};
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
const CHK_F={la:"Botanischer Name",de:"Deutscher Name",syn:"Weitere Namen",fam:"Familie",typ:"Pflanzenart",hoehe:"Wuchs (Höhe × Breite)",farben:"Blütenfarbe",bluete:"Blütezeit",laub:"Laub",st:"Standort",boden:"Boden",verw:"Verwendung",bes:"Besonderes (auch Giftigkeit)",erk:"Merkmale (daran erkennst du sie)"};
const CHK_FMT={la:'Text, z. B. "Abies alba" oder mit Sorte "Acer palmatum \'Bloodgood\'"',de:"Text: der in der Schweiz gebräuchliche deutsche Name",syn:'Liste von Texten, z. B. ["Edeltanne"]',fam:'Text "Lateinisch (Deutsch)", z. B. "Pinaceae (Kieferngewächse)"',typ:"genau einer von: "+TYPEN.join(", "),hoehe:'Text "Höhe × Breite", z. B. "30–50 m × 6–10 m" oder "20–40 cm × 30 cm"',farben:"Liste aus: "+Object.keys(COL).join(", "),bluete:"[von, bis] als Monatszahlen 1–12, oder null wenn die Pflanze keine Zierblüte hat",laub:"Text, beginnt mit Immergrün, Sommergrün oder Wintergrün",st:'Buchstaben aus S (Sonne), H (Halbschatten), A (Schatten), z. B. "SH"',boden:'Text, z. B. "Frisch, humos, kalkarm"',verw:'Text, z. B. "Solitär, Hecke"',bes:'Text; ist die Pflanze giftig, beginnt er mit "Giftig (" und den giftigen Teilen',erk:"Text: 2–3 sichere Merkmale, die man an der lebenden Pflanze sieht oder riecht, mit «; » getrennt"};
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
async function wkJson(u) { for (let i = 0; i < 3; i++) { const r = await fetch(u, { headers: { "user-agent": UA, "api-user-agent": UA } }); if (r.ok) return r.json(); if (r.status !== 429 && r.status < 500) throw new Error(r.status); await new Promise(z => setTimeout(z, 1500 * (i + 1))); } throw new Error(429); }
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
  /* über die GBIF-Nummer der Art: findet auch Fotos, die unter einem Synonym gespeichert sind */
  const g=await wkGbif(la).catch(()=>({key:0}));
  const j=await wkJson(`https://api.gbif.org/v1/occurrence/search?datasetKey=${PN_DS}&${g.key?"taxonKey="+g.key:"scientificName="+encodeURIComponent(la)}&mediaType=StillImage&limit=150`);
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
/* 4b) alle iNaturalist-Fotos der Art (Forschungsqualität), ohne Organ: die KI ordnet sie zu */
async function wkInatAll(la,nach="votes"){
  const t=await wkJson(`${INAT}/taxa?q=${encodeURIComponent(la)}&is_active=true&per_page=5`);
  const tx=(t.results||[]).find(x=>fold(x.name)===fold(la))||(t.results||[]).find(x=>x.rank==="species"||x.rank==="hybrid");if(!tx)return [];
  const r=await wkJson(`${INAT}/observations?taxon_id=${tx.id}&photos=true&quality_grade=research&photo_license=${INAT_LIC}&per_page=24&order_by=${nach}`);
  return (r.results||[]).map(o=>inPhoto((o.photos||[])[0],o.id)).filter(Boolean);
}
/* 2b) Fotos direkt im Commons-Ordner der Art (nicht nur in Unterordnern); Organ aus dem Dateinamen, sonst entscheidet die KI */
async function wkCatFiles(cat,n=30){
  if(!cat)return [];
  const r=await wkJson(CM+"&generator=categorymembers&gcmtype=file&gcmlimit="+n+"&gcmtitle="+encodeURIComponent("Category:"+cat));
  return cmItems(r).filter(x=>!WK_BAD.test(x.t||"")).map(x=>({...x,k:wkKindOf(x.t||"")||""}));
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
/* Name für die Fotosuche. Sortengruppen, die wie eine bestimmte Art aussehen, brauchen deren Namen: sonst zeigen z. B. Hänge-Geranie und
   aufrechte Geranie dieselben Gattungs-Fotos. Übrige Gruppen («Gazania Cultivars») → Gattung, Handelsnamen → gültiger Name. */
const WK_ALIAS={"Monstera minima":"Rhaphidophora tetrasperma","Eriocapitella japonica":"Anemone hupehensis",
  "Begonia Semperflorens-Gruppe":"Begonia cucullata","Begonia Rex-Gruppe":"Begonia rex","Begonia Elatior-Gruppe":"Begonia × hiemalis","Begonia Tuberhybrida-Gruppe":"Begonia × tuberhybrida",
  "Pelargonium Peltatum-Gruppe":"Pelargonium peltatum","Pelargonium Zonale-Gruppe":"Pelargonium × hortorum","Phlox Paniculata-Gruppe":"Phlox paniculata","Phlox Subulata-Gruppe":"Phlox subulata",
  "Impatiens Neuguinea-Gruppe":"Impatiens hawkeri","Verbena Cultivars":"Verbena × hybrida","Aster Dumosus-Gruppe":"Symphyotrichum dumosum","Iris Germanica-Gruppe":"Iris germanica",
  "Paeonia Lactiflora-Gruppe":"Paeonia lactiflora","Delphinium Pacific-Giant-Gruppe":"Delphinium × cultorum","Rhododendron Catawbiense-Gruppe":"Rhododendron catawbiense",
  "Astilbe Arendsii-Gruppe":"Astilbe × arendsii","Leucanthemum Superbum-Gruppe":"Leucanthemum × superbum","Capsicum Grossum-Gruppe":"Capsicum annuum","Sinningia Cultivars":"Sinningia speciosa",
  "Clematis Cultivars":"Clematis × jackmanii","Primula Cultivars":"Primula vulgaris","Fuchsia Cultivars":"Fuchsia × hybrida","Fuchsia-Hybriden":"Fuchsia × hybrida","Gladiolus Cultivars":"Gladiolus × hortulanus",
  "Hylotelephium 'Herbstfreude'":"Hylotelephium telephium","Sedum 'Herbstfreude'":"Hylotelephium telephium"};
const wkNorm=la=>String(la||"").replace(/[‘’]/g,"'").replace(/\s+x\s+/g," × ").trim();
const wkSuchName=la=>{la=wkNorm(la);if(WK_ALIAS[la])return WK_ALIAS[la];la=la.replace(/\s+'.*'/g,"").trim();if(WK_ALIAS[la])return WK_ALIAS[la];
  const m=la.match(/^([A-Z][a-z]+)[\s-]+(?:Cultivars?|Hybriden?|Sorten|Gruppen|[A-Z][\w-]*-?Gruppe|[A-Z][\w-]*-Hybriden)$/);return m?m[1]:la};
/* Sorten sehen oft ganz anders aus als die Art (Korkenzieher-Hasel, Schneeball 'Roseum', Schlitz-Ahorn). Darum zuerst Fotos genau dieser Sorte:
   der Commons-Ordner «Art 'Sorte'» und Bilder, deren Titel Gattung und Sorte nennt. WK_ZUERST: andere Namen dafür, auch für Sortengruppen. */
const WK_ZUERST={"Hylotelephium 'Herbstfreude'":[["Hylotelephium","Herbstfreude"],["Sedum","Autumn Joy"]],"Sedum 'Herbstfreude'":[["Hylotelephium","Herbstfreude"],["Sedum","Autumn Joy"]],
  "Lamiastrum galeobdolon 'Florentinum'":[["Lamium galeobdolon","Florentinum"],["Lamiastrum galeobdolon","Florentinum"]],"Carex hachijoensis 'Evergold'":[["Carex hachijoensis","Evergold"],["Carex oshimensis","Evergold"]],
  "Aster Dumosus-Gruppe":[["Aster","dumosus"]],"Fuchsia Cultivars":[["Fuchsia","hybrida"]],"Fuchsia-Hybriden":[["Fuchsia","hybrida"]],"Gladiolus Cultivars":[["Gladiolus","hortulanus"]]};
const wkSorten=la=>{la=wkNorm(la);if(WK_ZUERST[la])return WK_ZUERST[la];const m=/^(.+?)\s+'(.+)'/.exec(la);return m?[[m[1],m[2]]]:[]};
const WK_KALT=/\b(snow|snowfall|ice|frost|winter|schnee|eis)\b/i;
async function wkSorte(la){
  const P={pflanze:[],blatt:[],bluete:[]},seen=new Set();
  const L=(await Promise.all(wkSorten(la).map(async([art,so])=>{
    const [ordner,such]=await Promise.all([/^[A-ZÄÖÜ]/.test(so)?wkCatFiles(`${art} '${so}'`,50).catch(()=>[]):[],
      wkJson(CM+"&generator=search&gsrnamespace=6&gsrlimit=40&gsrsearch="+encodeURIComponent(`"${art}" "${so}" filetype:bitmap`)).then(j=>cmItems(j,so).filter(x=>fold(x.t).includes(fold(art.split(" ")[0])))).catch(()=>[])]);
    /* aus einem grossen Ordner verteilt auswählen (sonst 20 Fotos vom gleichen Tag); Bilder mit Schnee und Eis zuletzt */
    const o2=ordner.filter(x=>!WK_KALT.test(x.t||"")),jede=Math.max(1,o2.length/16),wahl=o2.filter((x,i)=>Math.floor(i/jede)!==Math.floor((i-1)/jede));
    return such.filter(x=>!WK_KALT.test(x.t||"")).slice(0,12).concat(wahl,o2,such,ordner)}))).flat().filter(x=>!seen.has(x.u)&&seen.add(x.u)).slice(0,24);
  for(const x of L){const k=x.k||wkKindOf(x.t||"")||WK_KINDS.map(([kk])=>kk).sort((a,b)=>P[a].length-P[b].length)[0];P[k].push({...x,k})}
  return {n:L.length,pool:P};
}
/* GBIF: Nummer der Art und alle Synonyme (einmal pro Name) */
const WK_GB=new Map();
function wkGbif(n){
  if(!WK_GB.has(n))WK_GB.set(n,(async()=>{
    const j=await wkJson("https://api.gbif.org/v1/species/match?kingdom=Plantae&name="+encodeURIComponent(n.replace(" × "," x ")));
    if(!j||j.matchType==="NONE"||j.matchType==="HIGHERRANK")return {key:0,names:[]};
    const key=j.acceptedUsageKey||j.usageKey,names=[];if(j.species&&j.species!==n)names.push(j.species);
    const s=await wkJson(`https://api.gbif.org/v1/species/${key}/synonyms?limit=40`).catch(()=>({}));
    for(const x of (s.results||[]))if(x.rank==="SPECIES"&&x.canonicalName&&x.canonicalName!==n)names.push(x.canonicalName);
    return {key,names:[...new Set(names)]};
  })().catch(()=>({key:0,names:[]})));
  return WK_GB.get(n);
}
function wkMerge(a,b){
  const pool={},seen=new Set(),cand=[];
  for(const [k] of WK_KINDS)pool[k]=(a.pool[k]||[]).concat(b.pool[k]||[]).filter(x=>x&&x.u&&!seen.has(x.u)&&seen.add(x.u));
  for(const [k] of WK_KINDS)cand.push(...pool[k].slice(0,WK_CHECK));
  return {wd:a.wd&&(a.wd.wiki||a.wd.img)?a.wd:b.wd,pool,cand};
}
async function wkCands(la){
  const [so,r]=await Promise.all([wkSorten(la).length?wkSorte(la).catch(()=>null):null,wkCandsArt(la)]);
  if(!so||!so.n)return r;
  /* Fotos der Sorte zuerst (höchstens 8 je Reihe); Fotos der Art füllen auf und tragen «o» (nur die Art, nicht die Sorte) */
  const art={};for(const [k] of WK_KINDS)art[k]=(r.pool[k]||[]).map(x=>({...x,o:1}));
  return wkMerge({wd:r.wd,pool:so.pool},{wd:r.wd,pool:art});
}
async function wkCandsArt(la){
  let r=await wkCands0(la);if(r.cand.length>=WK_CHECK)return r;
  const n=wkSuchName(la);
  /* zu wenig: auch unter den Synonymen suchen (alte und andere Namen, z. B. Sedum sieboldii → Hylotelephium sieboldii) */
  const gb=await wkGbif(n);
  for(const nm of gb.names.slice(0,5)){if(r.cand.length>=WK_CHECK*2)break;const r2=await wkCands0(nm).catch(()=>null);if(r2&&r2.cand.length)r=wkMerge(r,r2)}
  if(r.cand.length)return r;
  /* immer noch nichts (Name gibt es so nicht, z. B. «Alocasia platinum»): Gattung */
  const g=n.split(" ")[0];if(!g||g===n)return r;
  const r2=await wkCands0(g).catch(()=>null);return r2&&r2.cand.length?r2:r;
}
async function wkCands0(la){
  la=wkSuchName(la);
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
  /* wenig? dann alle Fotos im Commons-Ordner und alle iNaturalist-Fotos dazu – die KI prüft, was sie zeigen */
  if(WK_KINDS.reduce((s,[k])=>s+pool[k].length,0)<WK_N*6){
    const [cf,ia]=await Promise.all([wkCatFiles(cat).catch(()=>[]),wkInatAll(la).catch(()=>[])]);
    for(const x of cf.concat(ia)){const k=x.k||WK_KINDS.map(([kk])=>kk).sort((a,b)=>pool[a].length-pool[b].length)[0];pool[k].push(x)}
  }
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
/* Wiederholung: die neusten Uploads im Commons-Ordner (Art oder Sorte) und auf iNaturalist. So kommen mit der Zeit immer neue Fotos dazu. */
async function wkNeuste(la) {
  const so = wkSorten(la).filter(x => /^[A-ZÄÖÜ]/.test(x[1])), art = wkSuchName(la), wd = await wkData(art).catch(() => ({}));
  const ordner = so.length ? so.map(x => `${x[0]} '${x[1]}'`) : [wd.cat || art];
  const L = (await Promise.all([...ordner.map(c => wkJson(CM + "&generator=categorymembers&gcmtype=file&gcmsort=timestamp&gcmdir=desc&gcmlimit=20&gcmtitle=" + encodeURIComponent("Category:" + c)).then(r => cmItems(r).filter(x => !WK_BAD.test(x.t || "") && !WK_KALT.test(x.t || ""))).catch(() => [])),
    so.length ? [] : wkInatAll(art, "created_at").catch(() => [])])).flat();
  const P = { pflanze: 0, blatt: 0, bluete: 0 }, seen = new Set(), cand = [];
  for (const x of L) { if (!x.u || seen.has(x.u)) continue; seen.add(x.u); const k = wkKindOf(x.t || "") || Object.keys(P).sort((a, b) => P[a] - P[b])[0]; P[k]++; cand.push({ ...x, k }); }
  return { wd, cand };
}

const LISTE = [{"la": "Abies alba", "typ": "Nadelgehölz"}, {"la": "Ageratum houstonianum", "typ": "Beet-/Balkonpflanze"}, {"la": "Allium schoenoprasum", "typ": "Kraut/Gemüse"}, {"la": "Alternanthera ficoidea", "typ": "Beet-/Balkonpflanze"}, {"la": "Antirrhinum majus", "typ": "Beet-/Balkonpflanze"}, {"la": "Argyranthemum frutescens", "typ": "Kübelpflanze"}, {"la": "Begonia Semperflorens-Gruppe", "typ": "Beet-/Balkonpflanze"}, {"la": "Betula pendula", "typ": "Baum"}, {"la": "Bidens ferulifolia", "typ": "Beet-/Balkonpflanze"}, {"la": "Calendula officinalis", "typ": "Beet-/Balkonpflanze"}, {"la": "Calluna vulgaris", "typ": "Strauch"}, {"la": "Corylus avellana", "typ": "Strauch"}, {"la": "Dahlia Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Erica gracilis", "typ": "Kübelpflanze"}, {"la": "Fagus sylvatica", "typ": "Baum"}, {"la": "Fuchsia fulgens", "typ": "Kübelpflanze"}, {"la": "Gazania Cultivars", "typ": "Beet-/Balkonpflanze"}, {"la": "Helianthus annuus", "typ": "Beet-/Balkonpflanze"}, {"la": "Helichrysum petiolare", "typ": "Beet-/Balkonpflanze"}, {"la": "Impatiens Neuguinea-Gruppe", "typ": "Beet-/Balkonpflanze"}, {"la": "Lantana camara", "typ": "Kübelpflanze"}, {"la": "Larix decidua", "typ": "Nadelgehölz"}, {"la": "Levisticum officinale", "typ": "Kraut/Gemüse"}, {"la": "Ocimum basilicum", "typ": "Kraut/Gemüse"}, {"la": "Origanum vulgare", "typ": "Kraut/Gemüse"}, {"la": "Pelargonium Peltatum-Gruppe", "typ": "Beet-/Balkonpflanze"}, {"la": "Pelargonium Zonale-Gruppe", "typ": "Beet-/Balkonpflanze"}, {"la": "Petroselinum crispum", "typ": "Kraut/Gemüse"}, {"la": "Picea abies", "typ": "Nadelgehölz"}, {"la": "Pilea microphylla", "typ": "Zimmerpflanze"}, {"la": "Plectranthus forsteri", "typ": "Kübelpflanze"}, {"la": "Quercus robur", "typ": "Baum"}, {"la": "Rosmarinus officinalis", "typ": "Kraut/Gemüse"}, {"la": "Salvia farinacea", "typ": "Beet-/Balkonpflanze"}, {"la": "Salvia officinalis", "typ": "Kraut/Gemüse"}, {"la": "Sedum sieboldii", "typ": "Staude"}, {"la": "Skimmia japonica", "typ": "Strauch"}, {"la": "Sorbus aucuparia", "typ": "Baum"}, {"la": "Thymus vulgaris", "typ": "Kraut/Gemüse"}, {"la": "Ceropegia linearis", "typ": "Zimmerpflanze"}, {"la": "Kalanchoe blossfeldiana", "typ": "Zimmerpflanze"}, {"la": "Euphorbia pulcherrima", "typ": "Zimmerpflanze"}, {"la": "Cyclamen persicum", "typ": "Zimmerpflanze"}, {"la": "Schlumbergera × buckleyi", "typ": "Zimmerpflanze"}, {"la": "Viola × wittrockiana", "typ": "Beet-/Balkonpflanze"}, {"la": "Viola cornuta", "typ": "Staude"}, {"la": "Tagetes patula", "typ": "Beet-/Balkonpflanze"}, {"la": "Lavandula angustifolia", "typ": "Strauch"}, {"la": "Rosa canina", "typ": "Strauch"}, {"la": "Sambucus nigra", "typ": "Strauch"}, {"la": "Alchemilla mollis", "typ": "Staude"}, {"la": "Echinacea purpurea", "typ": "Staude"}, {"la": "Monstera deliciosa", "typ": "Zimmerpflanze"}, {"la": "Ficus elastica", "typ": "Zimmerpflanze"}, {"la": "Hedera helix", "typ": "Kletterpflanze"}, {"la": "Miscanthus sinensis", "typ": "Gras/Farn"}, {"la": "Festuca glauca", "typ": "Gras/Farn"}, {"la": "Nephrolepis exaltata", "typ": "Zimmerpflanze"}, {"la": "Amaranthus caudatus", "typ": "Beet-/Balkonpflanze"}, {"la": "Callistephus chinensis", "typ": "Beet-/Balkonpflanze"}, {"la": "Citrus limon", "typ": "Kübelpflanze"}, {"la": "Olea europaea", "typ": "Kübelpflanze"}, {"la": "Pulsatilla vulgaris", "typ": "Staude"}, {"la": "Ficus benjamina", "typ": "Zimmerpflanze"}, {"la": "Abies nordmanniana", "typ": "Nadelgehölz"}, {"la": "Ficus pumila", "typ": "Kletterpflanze"}, {"la": "Achillea millefolium", "typ": "Staude"}, {"la": "Aconitum napellus", "typ": "Staude"}, {"la": "Hyacinthus orientalis", "typ": "Zwiebel/Knolle"}, {"la": "Muscari armeniacum", "typ": "Zwiebel/Knolle"}, {"la": "Ligustrum vulgare", "typ": "Strauch"}, {"la": "Spiraea × vanhouttei", "typ": "Strauch"}, {"la": "Forsythia × intermedia", "typ": "Strauch"}, {"la": "Cornus mas", "typ": "Strauch"}, {"la": "Spiraea japonica 'Anthony Waterer'", "typ": "Strauch"}, {"la": "Tilia cordata", "typ": "Baum"}, {"la": "Saintpaulia ionantha", "typ": "Zimmerpflanze"}, {"la": "Gaultheria procumbens", "typ": "Strauch"}, {"la": "Dieffenbachia seguine", "typ": "Zimmerpflanze"}, {"la": "Rhododendron simsii", "typ": "Zimmerpflanze"}, {"la": "Oxalis tetraphylla", "typ": "Zwiebel/Knolle"}, {"la": "Epipremnum aureum", "typ": "Zimmerpflanze"}, {"la": "Kalanchoe beharensis", "typ": "Sukkulente"}, {"la": "Vinca minor", "typ": "Staude"}, {"la": "Ficus carica", "typ": "Kübelpflanze"}, {"la": "Crassula ovata", "typ": "Sukkulente"}, {"la": "Aloe vera", "typ": "Sukkulente"}, {"la": "Beaucarnea recurvata", "typ": "Sukkulente"}, {"la": "Dracaena reflexa", "typ": "Zimmerpflanze"}, {"la": "Asparagus densiflorus", "typ": "Zimmerpflanze"}, {"la": "Lobularia maritima", "typ": "Beet-/Balkonpflanze"}, {"la": "Ipomoea batatas", "typ": "Kraut/Gemüse"}, {"la": "Verbena Cultivars", "typ": "Beet-/Balkonpflanze"}, {"la": "Nemesia strumosa", "typ": "Beet-/Balkonpflanze"}, {"la": "Brachyscome multifida", "typ": "Beet-/Balkonpflanze"}, {"la": "Santolina chamaecyparissus", "typ": "Strauch"}, {"la": "Thunbergia alata", "typ": "Kletterpflanze"}, {"la": "Cleome houtteana", "typ": "Beet-/Balkonpflanze"}, {"la": "Dianthus barbatus", "typ": "Staude"}, {"la": "Petunia × atkinsiana", "typ": "Beet-/Balkonpflanze"}, {"la": "Portulaca grandiflora", "typ": "Beet-/Balkonpflanze"}, {"la": "Glechoma hederacea", "typ": "Wildpflanze"}, {"la": "Heliotropium arborescens", "typ": "Kübelpflanze"}, {"la": "Echeveria elegans", "typ": "Sukkulente"}, {"la": "Bougainvillea glabra", "typ": "Kübelpflanze"}, {"la": "Ginkgo biloba", "typ": "Baum"}, {"la": "Hydrangea macrophylla", "typ": "Strauch"}, {"la": "Asteriscus maritimus", "typ": "Beet-/Balkonpflanze"}, {"la": "Lysimachia nummularia", "typ": "Staude"}, {"la": "Osteospermum ecklonis", "typ": "Beet-/Balkonpflanze"}, {"la": "Erigeron annuus", "typ": "Wildpflanze"}, {"la": "Agave americana", "typ": "Sukkulente"}, {"la": "Eriocapitella japonica", "typ": "Staude"}, {"la": "Brugmansia suaveolens", "typ": "Kübelpflanze"}, {"la": "Euphorbia hypericifolia", "typ": "Beet-/Balkonpflanze"}, {"la": "Callistemon rugulosus", "typ": "Kübelpflanze"}, {"la": "Hylotelephium 'Herbstfreude'", "typ": "Staude"}, {"la": "Citrus sinensis", "typ": "Kübelpflanze"}, {"la": "Rudbeckia fulgida", "typ": "Staude"}, {"la": "Laurus nobilis", "typ": "Kübelpflanze"}, {"la": "Acer palmatum", "typ": "Strauch"}, {"la": "Lycianthes rantonnetii", "typ": "Kübelpflanze"}, {"la": "Acer rubrum", "typ": "Baum"}, {"la": "Nerium oleander", "typ": "Kübelpflanze"}, {"la": "Ilex aquifolium", "typ": "Strauch"}, {"la": "Solanum jasminoides", "typ": "Kletterpflanze"}, {"la": "Prunus spinosa", "typ": "Strauch"}, {"la": "Trachycarpus fortunei", "typ": "Kübelpflanze"}, {"la": "Imperata cylindrica", "typ": "Gras/Farn"}, {"la": "Achillea filipendulina", "typ": "Staude"}, {"la": "Pteridium aquilinum", "typ": "Gras/Farn"}, {"la": "Anemone x hybrida 'Honorine Jobert'", "typ": "Staude"}, {"la": "Polypodium vulgare", "typ": "Gras/Farn"}, {"la": "Aster Dumosus-Gruppe", "typ": "Staude"}, {"la": "Lilium Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Aubrieta Cultivars", "typ": "Staude"}, {"la": "Musa basjoo", "typ": "Kübelpflanze"}, {"la": "Aurinia saxatilis", "typ": "Staude"}, {"la": "Sedum album", "typ": "Staude"}, {"la": "Brunnera macrophylla", "typ": "Staude"}, {"la": "Geranium himalayense", "typ": "Staude"}, {"la": "Campanula persicifolia", "typ": "Staude"}, {"la": "Salvia nemorosa", "typ": "Staude"}, {"la": "Ceratostigma plumbaginoides", "typ": "Staude"}, {"la": "Trollius europaeus", "typ": "Staude"}, {"la": "Convallaria majalis", "typ": "Staude"}, {"la": "Heuchera americana", "typ": "Staude"}, {"la": "Crocus vernus", "typ": "Zwiebel/Knolle"}, {"la": "Aster amellus", "typ": "Staude"}, {"la": "Delphinium Pacific-Giant-Gruppe", "typ": "Staude"}, {"la": "Helichrysum italicum", "typ": "Strauch"}, {"la": "Dicentra spectabilis", "typ": "Staude"}, {"la": "Thuja occidentalis 'Sunkist'", "typ": "Nadelgehölz"}, {"la": "Galanthus nivalis", "typ": "Zwiebel/Knolle"}, {"la": "Rumex acetosa", "typ": "Kraut/Gemüse"}, {"la": "Geranium sanguineum", "typ": "Staude"}, {"la": "Tulipa Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Iberis sempervirens", "typ": "Staude"}, {"la": "Narcissus Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Liatris spicata", "typ": "Staude"}, {"la": "Crocus Hybriden", "typ": "Zwiebel/Knolle"}, {"la": "Melissa officinalis", "typ": "Staude"}, {"la": "Prunus serrulata 'Kanzan'", "typ": "Baum"}, {"la": "Mentha x piperita", "typ": "Staude"}, {"la": "Berberis aquifolium", "typ": "Strauch"}, {"la": "Narcissus Gruppen", "typ": "Zwiebel/Knolle"}, {"la": "Hamamelis mollis", "typ": "Strauch"}, {"la": "Paeonia Lactiflora-Gruppe", "typ": "Staude"}, {"la": "Weigela Cultivars", "typ": "Strauch"}, {"la": "Phlox Paniculata-Gruppe", "typ": "Staude"}, {"la": "Malus Cultivars", "typ": "Baum"}, {"la": "Phlox Subulata-Gruppe", "typ": "Staude"}, {"la": "Lythrum salicaria", "typ": "Staude"}, {"la": "Rudbeckia fulgida 'Goldsturm'", "typ": "Staude"}, {"la": "Scindapsus pictus 'Argyraeus'", "typ": "Zimmerpflanze"}, {"la": "Sedum 'Herbstfreude'", "typ": "Staude"}, {"la": "Heptapleurum arboricola", "typ": "Zimmerpflanze"}, {"la": "Sedum floriferum 'Weihenstephaner Gold'", "typ": "Staude"}, {"la": "Fittonia verschaffeltii", "typ": "Zimmerpflanze"}, {"la": "Tulipa Gruppen", "typ": "Zwiebel/Knolle"}, {"la": "Iris sibirica", "typ": "Staude"}, {"la": "Anthurium andraeanum", "typ": "Zimmerpflanze"}, {"la": "Betonica officinalis", "typ": "Staude"}, {"la": "Begonia Rex-Gruppe", "typ": "Zimmerpflanze"}, {"la": "Carduus defloratus", "typ": "Wildpflanze"}, {"la": "Chlorophytum comosum", "typ": "Zimmerpflanze"}, {"la": "Carlina acaulis", "typ": "Staude"}, {"la": "Chrysanthemum x grandiflorum", "typ": "Staude"}, {"la": "Ballota nigra", "typ": "Wildpflanze"}, {"la": "Dracaena fragrans", "typ": "Zimmerpflanze"}, {"la": "Fragaria vesca", "typ": "Staude"}, {"la": "Gerbera jamesonii", "typ": "Zimmerpflanze"}, {"la": "Colchicum autumnale", "typ": "Zwiebel/Knolle"}, {"la": "Phalaenopsis Cultivars", "typ": "Zimmerpflanze"}, {"la": "Crocus sativus", "typ": "Zwiebel/Knolle"}, {"la": "Primula Cultivars", "typ": "Staude"}, {"la": "Heuchera villosa", "typ": "Staude"}, {"la": "Schefflera arboricola", "typ": "Zimmerpflanze"}, {"la": "Rumex sanguineus", "typ": "Kraut/Gemüse"}, {"la": "Spathiphyllum wallisii", "typ": "Zimmerpflanze"}, {"la": "Rhododendron impeditum", "typ": "Strauch"}, {"la": "Yucca elephantipes", "typ": "Zimmerpflanze"}, {"la": "Ajuga reptans", "typ": "Staude"}, {"la": "Bellis perennis", "typ": "Staude"}, {"la": "Viola palustris", "typ": "Staude"}, {"la": "Canna indica", "typ": "Zwiebel/Knolle"}, {"la": "Trapa natans", "typ": "Wasserpflanze"}, {"la": "Erysimum x allionii", "typ": "Beet-/Balkonpflanze"}, {"la": "Rosa palustris", "typ": "Strauch"}, {"la": "Iresine diffusa", "typ": "Beet-/Balkonpflanze"}, {"la": "Lemna minor", "typ": "Wasserpflanze"}, {"la": "Fuchsia Cultivars", "typ": "Beet-/Balkonpflanze"}, {"la": "Phlox subulata", "typ": "Staude"}, {"la": "Impatiens walleriana", "typ": "Beet-/Balkonpflanze"}, {"la": "Sauromatum venosum", "typ": "Zwiebel/Knolle"}, {"la": "Lobelia erinus", "typ": "Beet-/Balkonpflanze"}, {"la": "Amorphophallus konjac", "typ": "Zwiebel/Knolle"}, {"la": "Myosotis sylvatica", "typ": "Beet-/Balkonpflanze"}, {"la": "Dracunculus vulgaris", "typ": "Zwiebel/Knolle"}, {"la": "Nicotiana x sanderae", "typ": "Beet-/Balkonpflanze"}, {"la": "Alocasia platinum", "typ": "Zimmerpflanze"}, {"la": "Rudbeckia hirta", "typ": "Beet-/Balkonpflanze"}, {"la": "Alocasia micholitziana 'Frydek'", "typ": "Zimmerpflanze"}, {"la": "Salvia splendens", "typ": "Beet-/Balkonpflanze"}, {"la": "Alocasia macrorrhizos", "typ": "Zimmerpflanze"}, {"la": "Sanvitalia procumbens", "typ": "Beet-/Balkonpflanze"}, {"la": "Philodendron gloriosum", "typ": "Zimmerpflanze"}, {"la": "Senecio cineraria", "typ": "Beet-/Balkonpflanze"}, {"la": "Hoya australis", "typ": "Zimmerpflanze"}, {"la": "Zinnia elegans", "typ": "Beet-/Balkonpflanze"}, {"la": "Monstera dubia", "typ": "Zimmerpflanze"}, {"la": "Acer campestre", "typ": "Baum"}, {"la": "Monstera adansonii", "typ": "Zimmerpflanze"}, {"la": "Acer palmatum 'Atropurpureum'", "typ": "Strauch"}, {"la": "Monstera esqueleto", "typ": "Zimmerpflanze"}, {"la": "Amelanchier lamarckii", "typ": "Strauch"}, {"la": "Calathea lancifolia", "typ": "Zimmerpflanze"}, {"la": "Buxus sempervirens", "typ": "Strauch"}, {"la": "Monstera deliciosa 'Thai Constellation'", "typ": "Zimmerpflanze"}, {"la": "Carpinus betulus", "typ": "Baum"}, {"la": "Monstera deliciosa 'Borsigiana'", "typ": "Zimmerpflanze"}, {"la": "Caryopteris x clandonensis", "typ": "Strauch"}, {"la": "Monstera minima", "typ": "Zimmerpflanze"}, {"la": "Chamaecyparis obtusa 'Nana Gracilis'", "typ": "Nadelgehölz"}, {"la": "Sansevieria cylindrica", "typ": "Sukkulente"}, {"la": "Clematis montana", "typ": "Kletterpflanze"}, {"la": "Jasminum officinale", "typ": "Kletterpflanze"}, {"la": "Crataegus laevigata", "typ": "Strauch"}, {"la": "Silybum marianum", "typ": "Kraut/Gemüse"}, {"la": "Cytisus x praecox", "typ": "Strauch"}, {"la": "Zaluzianskya ovata", "typ": "Beet-/Balkonpflanze"}, {"la": "Erica carnea", "typ": "Strauch"}, {"la": "Stevia rebaudiana", "typ": "Kraut/Gemüse"}, {"la": "Hamamelis x intermedia", "typ": "Strauch"}, {"la": "Humulus lupulus", "typ": "Kletterpflanze"}, {"la": "Hibiscus syriacus", "typ": "Strauch"}, {"la": "Curcuma longa", "typ": "Kraut/Gemüse"}, {"la": "Jasminum nudiflorum", "typ": "Strauch"}, {"la": "Zingiber officinale", "typ": "Kraut/Gemüse"}, {"la": "Magnolia stellata", "typ": "Strauch"}, {"la": "Rheum rhabarbarum", "typ": "Kraut/Gemüse"}, {"la": "Parthenocissus tricuspidata 'Veitchii'", "typ": "Kletterpflanze"}, {"la": "Coleus scutellarioides", "typ": "Beet-/Balkonpflanze"}, {"la": "Phyllostachys aurea", "typ": "Gras/Farn"}, {"la": "Scabiosa atropurpurea", "typ": "Beet-/Balkonpflanze"}, {"la": "Pinus mugo", "typ": "Nadelgehölz"}, {"la": "Aquilegia vulgaris", "typ": "Staude"}, {"la": "Potentilla fruticosa", "typ": "Strauch"}, {"la": "Lewisia cotyledon", "typ": "Staude"}, {"la": "Rhododendron Catawbiense-Gruppe", "typ": "Strauch"}, {"la": "Jacobaea maritima", "typ": "Beet-/Balkonpflanze"}, {"la": "Rosa Gruppen", "typ": "Strauch"}, {"la": "Kalanchoe ceratophylla", "typ": "Sukkulente"}, {"la": "Syringa vulgaris 'Andenken an Ludwig Späth'", "typ": "Strauch"}, {"la": "Euphorbia peplus", "typ": "Wildpflanze"}, {"la": "Taxus baccata", "typ": "Nadelgehölz"}, {"la": "Salvia microphylla", "typ": "Strauch"}, {"la": "Thuja occidentalis 'Smaragd'", "typ": "Nadelgehölz"}, {"la": "Aristaloe aristata", "typ": "Sukkulente"}, {"la": "Viburnum lantana", "typ": "Strauch"}, {"la": "Fuchsia magellanica", "typ": "Strauch"}, {"la": "Weigela 'Bristol Ruby'", "typ": "Strauch"}, {"la": "Pelargonium × hortorum", "typ": "Beet-/Balkonpflanze"}, {"la": "Wisteria sinensis", "typ": "Kletterpflanze"}, {"la": "Mesembryanthemum cordifolium", "typ": "Sukkulente"}, {"la": "Asplenium scolopendrium", "typ": "Gras/Farn"}, {"la": "Ensete ventricosum", "typ": "Kübelpflanze"}, {"la": "Aster novae-angliae", "typ": "Staude"}, {"la": "Aloe arborescens", "typ": "Sukkulente"}, {"la": "Aster novi-belgii", "typ": "Staude"}, {"la": "Aeonium arboreum", "typ": "Sukkulente"}, {"la": "Astilbe Arendsii-Gruppe", "typ": "Staude"}, {"la": "Sempervivum tectorum", "typ": "Staude"}, {"la": "Athyrium filix-femina", "typ": "Gras/Farn"}, {"la": "Chaenomeles speciosa", "typ": "Strauch"}, {"la": "Bergenia 'Oeschberg'", "typ": "Staude"}, {"la": "Ipomoea indica", "typ": "Kletterpflanze"}, {"la": "Carex morrowii", "typ": "Gras/Farn"}, {"la": "Fuchsia-Hybriden", "typ": "Beet-/Balkonpflanze"}, {"la": "Cortaderia selloana", "typ": "Gras/Farn"}, {"la": "Gaura lindheimeri", "typ": "Staude"}, {"la": "Digitalis purpurea", "typ": "Staude"}, {"la": "Scaevola aemula", "typ": "Beet-/Balkonpflanze"}, {"la": "Doronicum orientale", "typ": "Staude"}, {"la": "Dryopteris filix-mas", "typ": "Gras/Farn"}, {"la": "Fritillaria imperialis", "typ": "Zwiebel/Knolle"}, {"la": "Oenothera lindheimeri", "typ": "Staude"}, {"la": "Gentiana acaulis", "typ": "Staude"}, {"la": "Gypsophila paniculata", "typ": "Staude"}, {"la": "Helenium x cultorum", "typ": "Staude"}, {"la": "Helleborus niger", "typ": "Staude"}, {"la": "Hemerocallis Cultivars", "typ": "Staude"}, {"la": "Heuchera x brizoides", "typ": "Staude"}, {"la": "Hosta sieboldiana", "typ": "Staude"}, {"la": "Hypericum calycinum", "typ": "Strauch"}, {"la": "Imperata cylindrica 'Red Baron'", "typ": "Gras/Farn"}, {"la": "Iris Germanica-Gruppe", "typ": "Staude"}, {"la": "Lamiastrum galeobdolon 'Florentinum'", "typ": "Staude"}, {"la": "Leontopodium alpinum", "typ": "Staude"}, {"la": "Leucanthemum Superbum-Gruppe", "typ": "Staude"}, {"la": "Leucojum vernum", "typ": "Zwiebel/Knolle"}, {"la": "Lilium Gruppen", "typ": "Zwiebel/Knolle"}, {"la": "Lysimachia punctata", "typ": "Staude"}, {"la": "Nymphaea lotus", "typ": "Wasserpflanze"}, {"la": "Papaver orientale", "typ": "Staude"}, {"la": "Pennisetum alopecuroides 'Hameln'", "typ": "Gras/Farn"}, {"la": "Physalis alkekengi", "typ": "Staude"}, {"la": "Scilla siberica", "typ": "Zwiebel/Knolle"}, {"la": "Acer palmatum 'Dissectum'", "typ": "Strauch"}, {"la": "Acer platanoides", "typ": "Baum"}, {"la": "Acer pseudoplatanus", "typ": "Baum"}, {"la": "Aesculus hippocastanum", "typ": "Baum"}, {"la": "Callicarpa bodinieri", "typ": "Strauch"}, {"la": "Clematis Cultivars", "typ": "Kletterpflanze"}, {"la": "Corylus avellana 'Contorta'", "typ": "Strauch"}, {"la": "Cotinus coggygria 'Royal Purple'", "typ": "Strauch"}, {"la": "Euonymus europaeus", "typ": "Strauch"}, {"la": "Fraxinus excelsior", "typ": "Baum"}, {"la": "Ilex aquifolium 'Alaska'", "typ": "Strauch"}, {"la": "Ilex verticillata", "typ": "Strauch"}, {"la": "Juniperus communis", "typ": "Nadelgehölz"}, {"la": "Juniperus procumbens 'Nana'", "typ": "Nadelgehölz"}, {"la": "Kolkwitzia amabilis", "typ": "Strauch"}, {"la": "Laburnum x watereri 'Vossii'", "typ": "Baum"}, {"la": "Mahonia aquifolium", "typ": "Strauch"}, {"la": "Malus domestica", "typ": "Baum"}, {"la": "Perovskia atriplicifolia", "typ": "Strauch"}, {"la": "Picea pungens 'Koster'", "typ": "Nadelgehölz"}, {"la": "Pinus nigra", "typ": "Nadelgehölz"}, {"la": "Pinus sylvestris", "typ": "Nadelgehölz"}, {"la": "Platanus x hispanica", "typ": "Baum"}, {"la": "Prunus cerasifera 'Woodii'", "typ": "Baum"}, {"la": "Ribes sanguineum", "typ": "Strauch"}, {"la": "Rubus idaeus", "typ": "Strauch"}, {"la": "Salix caprea", "typ": "Strauch"}, {"la": "Vaccinium myrtillus", "typ": "Strauch"}, {"la": "Viburnum opulus 'Roseum'", "typ": "Strauch"}, {"la": "Viburnum x bodnantense", "typ": "Strauch"}, {"la": "Adiantum raddianum", "typ": "Gras/Farn"}, {"la": "Aechmea fasciata", "typ": "Zimmerpflanze"}, {"la": "Aeschynanthus radicans", "typ": "Zimmerpflanze"}, {"la": "Aglaonema commutatum", "typ": "Zimmerpflanze"}, {"la": "Alocasia sanderiana", "typ": "Zimmerpflanze"}, {"la": "Alstroemeria Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Ananas comosus 'Variegata'", "typ": "Zimmerpflanze"}, {"la": "Anemone coronaria", "typ": "Zwiebel/Knolle"}, {"la": "Araucaria heterophylla", "typ": "Nadelgehölz"}, {"la": "Aspidistra elatior", "typ": "Zimmerpflanze"}, {"la": "Asplenium nidus", "typ": "Gras/Farn"}, {"la": "Begonia Elatior-Gruppe", "typ": "Zimmerpflanze"}, {"la": "Calathea crocata", "typ": "Zimmerpflanze"}, {"la": "Calathea makoyana", "typ": "Zimmerpflanze"}, {"la": "Campanula portenschlagiana 'Get Me'", "typ": "Staude"}, {"la": "Capsicum annuum", "typ": "Kraut/Gemüse"}, {"la": "Carex brunnea 'Variegata'", "typ": "Gras/Farn"}, {"la": "Chamaedorea elegans", "typ": "Zimmerpflanze"}, {"la": "Cissus alata", "typ": "Kletterpflanze"}, {"la": "Clivia miniata", "typ": "Zimmerpflanze"}, {"la": "Codiaeum variegatum", "typ": "Zimmerpflanze"}, {"la": "Coffea arabica", "typ": "Zimmerpflanze"}, {"la": "Cordyline fruticosa", "typ": "Zimmerpflanze"}, {"la": "Cryptanthus bivittatus", "typ": "Zimmerpflanze"}, {"la": "Cymbidium Cultivars", "typ": "Zimmerpflanze"}, {"la": "Cyperus alternifolius", "typ": "Gras/Farn"}, {"la": "Dianthus caryophyllus", "typ": "Staude"}, {"la": "Dracaena braunii", "typ": "Zimmerpflanze"}, {"la": "Echinocactus grusonii", "typ": "Sukkulente"}, {"la": "Euonymus japonicus", "typ": "Strauch"}, {"la": "Euphorbia milii", "typ": "Sukkulente"}, {"la": "Euphorbia trigona", "typ": "Sukkulente"}, {"la": "Eustoma grandiflorum", "typ": "Beet-/Balkonpflanze"}, {"la": "Exacum affine", "typ": "Zimmerpflanze"}, {"la": "Fatsia japonica", "typ": "Strauch"}, {"la": "Ficus binnendijkii", "typ": "Zimmerpflanze"}, {"la": "Freesia Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Gladiolus Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Guzmania lingulata", "typ": "Zimmerpflanze"}, {"la": "Haworthia attenuata", "typ": "Sukkulente"}, {"la": "Hippeastrum Cultivars", "typ": "Zwiebel/Knolle"}, {"la": "Howea forsteriana", "typ": "Zimmerpflanze"}, {"la": "Hoya carnosa", "typ": "Kletterpflanze"}, {"la": "Hoya linearis", "typ": "Zimmerpflanze"}, {"la": "Hypoestes phyllostachya", "typ": "Zimmerpflanze"}, {"la": "Iris x hollandica", "typ": "Zwiebel/Knolle"}, {"la": "Jasminum polyanthum", "typ": "Kletterpflanze"}, {"la": "Matthiola incana", "typ": "Beet-/Balkonpflanze"}, {"la": "Muehlenbeckia complexa", "typ": "Kletterpflanze"}, {"la": "Musa acuminata", "typ": "Zimmerpflanze"}, {"la": "Paphiopedilum Cultivars", "typ": "Zimmerpflanze"}, {"la": "Passiflora caerulea", "typ": "Kletterpflanze"}, {"la": "Peperomia caperata", "typ": "Zimmerpflanze"}, {"la": "Peperomia obtusifolia", "typ": "Zimmerpflanze"}, {"la": "Philodendron erubescens", "typ": "Kletterpflanze"}, {"la": "Philodendron hederaceum", "typ": "Kletterpflanze"}, {"la": "Platycerium bifurcatum", "typ": "Gras/Farn"}, {"la": "Plectranthus scutellarioides", "typ": "Zimmerpflanze"}, {"la": "Primula obconica", "typ": "Zimmerpflanze"}, {"la": "Pteris cretica", "typ": "Gras/Farn"}, {"la": "Ranunculus asiaticus", "typ": "Zwiebel/Knolle"}, {"la": "Rhapis excelsa", "typ": "Zimmerpflanze"}, {"la": "Rhipsalis baccifera", "typ": "Sukkulente"}, {"la": "Sansevieria trifasciata", "typ": "Sukkulente"}, {"la": "Schefflera actinophylla", "typ": "Zimmerpflanze"}, {"la": "Schefflera elegantissima", "typ": "Zimmerpflanze"}, {"la": "Selaginella apoda", "typ": "Gras/Farn"}, {"la": "Sinningia Cultivars", "typ": "Zimmerpflanze"}, {"la": "Solanum pseudocapsicum", "typ": "Zimmerpflanze"}, {"la": "Stephanotis floribunda", "typ": "Kletterpflanze"}, {"la": "Streptocarpus Cultivars", "typ": "Zimmerpflanze"}, {"la": "Syngonium podophyllum", "typ": "Kletterpflanze"}, {"la": "Tillandsia cyanea", "typ": "Zimmerpflanze"}, {"la": "Trachelium caeruleum", "typ": "Beet-/Balkonpflanze"}, {"la": "Tradescantia fluminensis", "typ": "Zimmerpflanze"}, {"la": "Vriesea splendens", "typ": "Zimmerpflanze"}, {"la": "Zamioculcas zamiifolia", "typ": "Sukkulente"}, {"la": "Zantedeschia elliottiana", "typ": "Zwiebel/Knolle"}, {"la": "Agapanthus praecox", "typ": "Staude"}, {"la": "Camellia japonica", "typ": "Strauch"}, {"la": "Cestrum elegans", "typ": "Kübelpflanze"}, {"la": "Chamaerops humilis", "typ": "Kübelpflanze"}, {"la": "Cupressus macrocarpa 'Goldcrest'", "typ": "Nadelgehölz"}, {"la": "Cycas revoluta", "typ": "Kübelpflanze"}, {"la": "Hibiscus rosa-sinensis", "typ": "Kübelpflanze"}, {"la": "Lagerstroemia indica", "typ": "Kübelpflanze"}, {"la": "Phoenix canariensis", "typ": "Kübelpflanze"}, {"la": "Phormium tenax", "typ": "Staude"}, {"la": "Pittosporum tobira", "typ": "Kübelpflanze"}, {"la": "Plumbago auriculata", "typ": "Kübelpflanze"}, {"la": "Punica granatum", "typ": "Kübelpflanze"}, {"la": "Senna corymbosa", "typ": "Kübelpflanze"}, {"la": "Strelitzia reginae", "typ": "Kübelpflanze"}, {"la": "Viburnum tinus", "typ": "Strauch"}, {"la": "Washingtonia filifera", "typ": "Kübelpflanze"}, {"la": "Abutilon x hybridum", "typ": "Kübelpflanze"}, {"la": "Acorus gramineus", "typ": "Gras/Farn"}, {"la": "Begonia Tuberhybrida-Gruppe", "typ": "Zwiebel/Knolle"}, {"la": "Calibrachoa Cultivars", "typ": "Beet-/Balkonpflanze"}, {"la": "Carex hachijoensis 'Evergold'", "typ": "Gras/Farn"}, {"la": "Cobaea scandens", "typ": "Kletterpflanze"}, {"la": "Convolvulus sabatius", "typ": "Beet-/Balkonpflanze"}, {"la": "Cosmos bipinnatus", "typ": "Beet-/Balkonpflanze"}, {"la": "Cuphea ignea", "typ": "Beet-/Balkonpflanze"}, {"la": "Diascia Cultivars", "typ": "Beet-/Balkonpflanze"}, {"la": "Euphorbia hypericifolia 'Diamond Frost'", "typ": "Beet-/Balkonpflanze"}, {"la": "Fragaria x ananassa", "typ": "Kraut/Gemüse"}, {"la": "Gentiana scabra", "typ": "Staude"}, {"la": "Hebe x andersonii", "typ": "Strauch"}, {"la": "Ipomoea tricolor", "typ": "Kletterpflanze"}, {"la": "Iresine herbstii", "typ": "Beet-/Balkonpflanze"}, {"la": "Lathyrus odoratus", "typ": "Kletterpflanze"}, {"la": "Leucophyta brownii", "typ": "Beet-/Balkonpflanze"}, {"la": "Limonium sinuatum", "typ": "Beet-/Balkonpflanze"}, {"la": "Mandevilla sanderi", "typ": "Kletterpflanze"}, {"la": "Ricinus communis", "typ": "Beet-/Balkonpflanze"}, {"la": "Scaevola saligna", "typ": "Beet-/Balkonpflanze"}, {"la": "Sutera cordata", "typ": "Beet-/Balkonpflanze"}, {"la": "Tagetes erecta", "typ": "Beet-/Balkonpflanze"}, {"la": "Tropaeolum majus", "typ": "Beet-/Balkonpflanze"}, {"la": "Xerochrysum bracteatum", "typ": "Beet-/Balkonpflanze"}, {"la": "Allium porrum", "typ": "Kraut/Gemüse"}, {"la": "Apium graveolens", "typ": "Kraut/Gemüse"}, {"la": "Beta vulgaris", "typ": "Kraut/Gemüse"}, {"la": "Brassica oleracea", "typ": "Kraut/Gemüse"}, {"la": "Capsicum Grossum-Gruppe", "typ": "Kraut/Gemüse"}, {"la": "Cichorium endivia", "typ": "Kraut/Gemüse"}, {"la": "Cichorium intybus", "typ": "Kraut/Gemüse"}, {"la": "Cucumis sativus", "typ": "Kraut/Gemüse"}, {"la": "Cucurbita pepo", "typ": "Kraut/Gemüse"}, {"la": "Foeniculum vulgare", "typ": "Kraut/Gemüse"}, {"la": "Lactuca sativa", "typ": "Kraut/Gemüse"}, {"la": "Lycopersicon esculentum", "typ": "Kraut/Gemüse"}, {"la": "Solanum melongena", "typ": "Kraut/Gemüse"}, {"la": "Valerianella locusta", "typ": "Kraut/Gemüse"}];
/* weitere fertige Steckbriefe: Name -> Pflanzenart. Fotos dazu gibt es, sobald jemand die Pflanze anschaut */
const KATALOG = new Map([["Abelia × grandiflora", "Strauch"], ["Acaena buchananii", "Staude"], ["Acaena microphylla 'Kupferteppich'", "Staude"], ["Acanthus spinosus", "Staude"], ["Acer japonicum 'Aconitifolium'", "Strauch"], ["Acer negundo", "Baum"], ["Acer saccharinum", "Baum"], ["Acer shirasawanum 'Aureum'", "Strauch"], ["Achillea 'Moonshine'", "Staude"], ["Achillea ptarmica 'The Pearl'", "Staude"], ["Achillea tomentosa", "Staude"], ["Aconitum carmichaelii 'Arendsii'", "Staude"], ["Aconitum vulparia", "Staude"], ["Acorus calamus", "Wasserpflanze"], ["Acorus calamus 'Variegatus'", "Wasserpflanze"], ["Actaea acerina 'Compacta'", "Staude"], ["Actaea racemosa", "Staude"], ["Actaea simplex", "Staude"], ["Adiantum pedatum", "Gras/Farn"], ["Adiantum venustum", "Gras/Farn"], ["Aesculus × carnea 'Briotii'", "Baum"], ["Aesculus parviflora", "Strauch"], ["Aethionema armenum 'Warley Rose'", "Staude"], ["Agastache Cultivars", "Staude"], ["Ajania pacifica", "Beet-/Balkonpflanze"], ["Alcea rosea", "Staude"], ["Alchemilla alpina", "Staude"], ["Alchemilla vulgaris", "Staude"], ["Alisma plantago-aquatica", "Wasserpflanze"], ["Allium christophii", "Zwiebel/Knolle"], ["Alnus glutinosa", "Baum"], ["Alyssum montanum", "Staude"], ["Amelanchier ovalis", "Strauch"], ["Anacyclus pyrethrum", "Staude"], ["Anaphalis triplinervis", "Staude"], ["Anchusa azurea", "Staude"], ["Androsace sarmentosa", "Staude"], ["Anemone blanda", "Zwiebel/Knolle"], ["Anemone × hybrida", "Staude"], ["Anemone nemorosa", "Staude"], ["Anemone sylvestris", "Staude"], ["Antennaria dioica", "Staude"], ["Anthemis tinctoria", "Staude"], ["Anthericum liliago", "Staude"], ["Aquilegia Cultivars", "Staude"], ["Arabis caucasica", "Staude"], ["Arabis ferdinandi-coburgii 'Variegata'", "Staude"], ["Arenaria montana", "Staude"], ["Aristolochia macrophylla", "Kletterpflanze"], ["Armeria maritima", "Staude"], ["Armoracia rusticana", "Kraut/Gemüse"], ["Aronia melanocarpa", "Strauch"], ["Artemisia 'Powis Castle'", "Staude"], ["Artemisia absinthium", "Staude"], ["Artemisia dracunculus", "Kraut/Gemüse"], ["Arum italicum", "Staude"], ["Aruncus dioicus", "Staude"], ["Arundo donax", "Gras/Farn"], ["Asarum europaeum", "Staude"], ["Asclepias tuberosa", "Staude"], ["Asphodeline lutea", "Staude"], ["Asplenium trichomanes", "Gras/Farn"], ["Aster alpinus", "Staude"], ["Aster divaricatus", "Staude"], ["Aster ericoides", "Staude"], ["Aster × frikartii", "Staude"], ["Aster tongolensis", "Staude"], ["Astilbe chinensis 'Pumila'", "Staude"], ["Astilbe Japonica-Gruppe", "Staude"], ["Astilbe Simplicifolia-Gruppe", "Staude"], ["Astilboides tabularis", "Staude"], ["Astrantia major", "Staude"], ["Azorella trifurcata", "Staude"], ["Baptisia australis", "Staude"], ["Berberis candidula", "Strauch"], ["Berberis thunbergii", "Strauch"], ["Bergenia Cultivars", "Staude"], ["Betula utilis", "Baum"], ["Blechnum spicant", "Gras/Farn"], ["Bouteloua gracilis", "Gras/Farn"], ["Briza media", "Gras/Farn"], ["Buddleja davidii 'Black Knight'", "Strauch"], ["Buglossoides purpurocaerulea", "Staude"], ["Buphthalmum salicifolium", "Staude"], ["Butomus umbellatus", "Wasserpflanze"], ["Buxus sempervirens 'Rotundifolia'", "Strauch"], ["Calamagrostis × acutiflora 'Karl Foerster'", "Gras/Farn"], ["Calamintha nepeta", "Staude"], ["Calla palustris", "Wasserpflanze"], ["Caltha palustris", "Staude"], ["Campanula 'Birch Hybrid'", "Staude"], ["Campanula carpatica", "Staude"], ["Campanula garganica", "Staude"], ["Campanula glomerata", "Staude"], ["Campanula latifolia", "Staude"], ["Campanula portenschlagiana", "Staude"], ["Campanula poscharskyana", "Staude"], ["Cardamine trifolia", "Staude"], ["Carex grayi", "Gras/Farn"], ["Carex morrowii 'Variegata'", "Gras/Farn"], ["Carex oshimensis 'Evergold'", "Gras/Farn"], ["Carex pendula", "Gras/Farn"], ["Carpinus betulus 'Fastigiata'", "Baum"], ["Castanea sativa", "Baum"], ["Catalpa bignonioides", "Baum"], ["Ceanothus × delilianus 'Gloire de Versailles'", "Strauch"], ["Cedrus deodara", "Nadelgehölz"], ["Centaurea dealbata", "Staude"], ["Centaurea macrocephala", "Staude"], ["Centaurea montana", "Staude"], ["Centranthus ruber 'Coccineus'", "Staude"], ["Cerastium tomentosum", "Staude"], ["Ceratophyllum demersum", "Wasserpflanze"], ["Cercidiphyllum japonicum", "Baum"], ["Cercis siliquastrum", "Strauch"], ["Chamaecyparis lawsoniana 'Alumii'", "Nadelgehölz"], ["Chamaecyparis pisifera 'Filifera Aurea'", "Nadelgehölz"], ["Chasmanthium latifolium", "Gras/Farn"], ["Chelone obliqua", "Staude"], ["Chionodoxa luciliae", "Zwiebel/Knolle"], ["Chrysanthemum Indicum-Gruppe", "Staude"], ["Chrysogonum virginianum", "Staude"], ["Coreopsis grandiflora", "Staude"], ["Coreopsis lanceolata", "Staude"], ["Coreopsis verticillata", "Staude"], ["Cornus alba 'Sibirica'", "Strauch"], ["Cornus controversa", "Baum"], ["Cornus kousa", "Strauch"], ["Cornus sericea 'Flaviramea'", "Strauch"], ["Corydalis lutea", "Staude"], ["Corylopsis pauciflora", "Strauch"], ["Corylopsis spicata", "Strauch"], ["Crataegus × lavalleei", "Baum"], ["Crocosmia Cultivars", "Zwiebel/Knolle"], ["Cyclamen coum", "Zwiebel/Knolle"], ["Cyclamen hederifolium", "Zwiebel/Knolle"], ["Cyperus longus", "Gras/Farn"], ["Cytisus scoparius", "Strauch"], ["Daphne mezereum", "Strauch"], ["Darmera peltata", "Staude"], ["Delosperma congestum 'Gold Nugget'", "Staude"], ["Delosperma cooperi", "Staude"], ["Delphinium Belladonna-Gruppe", "Staude"], ["Delphinium Elatum-Gruppe", "Staude"], ["Deschampsia cespitosa", "Gras/Farn"], ["Deutzia gracilis", "Strauch"], ["Dianthus carthusianorum", "Staude"], ["Dianthus deltoides", "Staude"], ["Dianthus gratianopolitanus", "Staude"], ["Dianthus Plumarius-Gruppe", "Staude"], ["Dicentra formosa", "Staude"], ["Dicentra spectabilis 'Alba'", "Staude"], ["Dictamnus albus", "Staude"], ["Digitalis 'Mertonensis'", "Staude"], ["Digitalis grandiflora", "Staude"], ["Digitalis purpurea 'Excelsior Hybrids'", "Staude"], ["Dodecatheon meadia", "Staude"], ["Draba aizoides", "Staude"], ["Dracocephalum ruyschianum", "Staude"], ["Dryas × suendermannii", "Staude"], ["Dryopteris affinis", "Gras/Farn"], ["Dryopteris erythrosora", "Gras/Farn"], ["Dypsis lutescens", "Zimmerpflanze"], ["Echinops bannaticus", "Staude"], ["Echinops ritro", "Staude"], ["Echium vulgare", "Staude"], ["Elaeagnus angustifolia", "Strauch"], ["Epimedium × perralchicum 'Frohnleiten'", "Staude"], ["Epimedium × rubrum", "Staude"], ["Epimedium × versicolor 'Sulphureum'", "Staude"], ["Epimedium × youngianum 'Niveum'", "Staude"], ["Eranthis hyemalis", "Zwiebel/Knolle"], ["Eremurus × isabellinus", "Staude"], ["Erigeron Cultivars", "Staude"], ["Erinus alpinus", "Staude"], ["Eriophorum angustifolium", "Gras/Farn"], ["Erodium × variabile", "Staude"], ["Eryngium alpinum", "Staude"], ["Eryngium planum 'Blauer Zwerg'", "Staude"], ["Euonymus alatus", "Strauch"], ["Euonymus fortunei 'Emerald 'n' Gold'", "Strauch"], ["Eupatorium maculatum", "Staude"], ["Euphorbia amygdaloides 'Purpurea'", "Staude"], ["Euphorbia griffithii 'Fireglow'", "Staude"], ["Euphorbia myrsinites", "Staude"], ["Euphorbia polychroma", "Staude"], ["Exochorda racemosa", "Strauch"], ["Fallopia baldschuanica", "Kletterpflanze"], ["Fargesia murieliae 'Jumbo'", "Gras/Farn"], ["Festuca gautieri", "Gras/Farn"], ["Ficus lyrata", "Zimmerpflanze"], ["Ficus microcarpa 'Ginseng'", "Zimmerpflanze"], ["Filipendula rubra 'Venusta'", "Staude"], ["Filipendula vulgaris 'Multiplex'", "Staude"], ["Fittonia albivenis", "Zimmerpflanze"], ["Fothergilla major", "Strauch"], ["Fraxinus ornus", "Baum"], ["Gaillardia Cultivars", "Staude"], ["Galium odoratum", "Staude"], ["Genista lydia", "Strauch"], ["Gentiana asclepiadea", "Staude"], ["Gentiana septemfida", "Staude"], ["Gentiana sino-ornata", "Staude"], ["Geranium 'Johnson's Blue'", "Staude"], ["Geranium 'Rozanne'", "Staude"], ["Geranium 'Tiny Monster'", "Staude"], ["Geranium × cantabrigiense", "Staude"], ["Geranium cinereum 'Ballerina'", "Staude"], ["Geranium dalmaticum", "Staude"], ["Geranium endressii", "Staude"], ["Geranium macrorrhizum", "Staude"], ["Geranium × magnificum 'Rosemoor'", "Staude"], ["Geranium × oxonianum", "Staude"], ["Geranium renardii", "Staude"], ["Geum coccineum 'Borisii'", "Staude"], ["Geum Cultivars", "Staude"], ["Gillenia trifoliata", "Staude"], ["Gleditsia triacanthos", "Baum"], ["Globularia cordifolia", "Staude"], ["Globularia punctata", "Staude"], ["Goniolimon tataricum", "Staude"], ["Gypsophila repens", "Staude"], ["Hedera helix Arborescent-Gruppe", "Strauch"], ["Helenium bigelovii 'The Bishop'", "Staude"], ["Helianthemum Cultivars", "Staude"], ["Helianthus decapetalus", "Staude"], ["Helictotrichon sempervirens", "Gras/Farn"], ["Heliopsis helianthoides", "Staude"], ["Helleborus foetidus", "Staude"], ["Helleborus orientalis", "Staude"], ["Hemerocallis 'Stella de Oro'", "Staude"], ["Hemerocallis citrina", "Staude"], ["Hepatica nobilis", "Staude"], ["Heuchera Cultivars", "Staude"], ["Heuchera micrantha 'Palace Purple'", "Staude"], ["× Heucherella tiarelloides", "Staude"], ["Hibiscus moscheutos", "Staude"], ["Hieracium pilosella", "Staude"], ["Hippophae rhamnoides", "Strauch"], ["Hippuris vulgaris", "Wasserpflanze"], ["Hosta Cultivars", "Staude"], ["Hosta lancifolia", "Staude"], ["Hosta ventricosa", "Staude"], ["Hydrangea anomala", "Kletterpflanze"], ["Hydrangea aspera", "Strauch"], ["Hydrangea paniculata 'Grandiflora'", "Strauch"], ["Hydrangea quercifolia", "Strauch"], ["Hydrocharis morsus-ranae", "Wasserpflanze"], ["Hypericum 'Hidcote'", "Strauch"], ["Hypericum olympicum", "Staude"], ["Hyssopus officinalis", "Kraut/Gemüse"], ["Iberis saxatilis", "Staude"], ["Ilex aquifolium 'Golden van Tol'", "Strauch"], ["Ilex crenata 'Convexa'", "Strauch"], ["Incarvillea delavayi", "Staude"], ["Inula ensifolia", "Staude"], ["Iris ensata", "Staude"], ["Iris pseudacorus", "Wasserpflanze"], ["Iris Pumila-Gruppe", "Staude"], ["Juglans regia", "Baum"], ["Juncus inflexus", "Gras/Farn"], ["Juniperus communis 'Green Carpet'", "Nadelgehölz"], ["Juniperus communis 'Hibernica'", "Nadelgehölz"], ["Juniperus communis 'Wallis'", "Nadelgehölz"], ["Juniperus virginiana 'Hetz'", "Nadelgehölz"], ["Kalmia latifolia", "Strauch"], ["Kerria japonica 'Pleniflora'", "Strauch"], ["Kirengeshoma palmata", "Staude"], ["Knautia macedonica", "Staude"], ["Kniphofia Cultivars", "Staude"], ["Kniphofia galpinii", "Staude"], ["Koeleria glauca", "Gras/Farn"], ["Koelreuteria paniculata", "Baum"], ["Lamium maculatum", "Staude"], ["Larix kaempferi", "Nadelgehölz"], ["Lathyrus latifolius", "Staude"], ["Lathyrus vernus", "Staude"], ["Lavatera Cultivars", "Staude"], ["Leptinella squalida", "Staude"], ["Lespedeza thunbergii", "Strauch"], ["Leucanthemum vulgare", "Staude"], ["Ligularia dentata", "Staude"], ["Ligularia przewalskii", "Staude"], ["Ligustrum ovalifolium", "Strauch"], ["Lilium martagon", "Zwiebel/Knolle"], ["Limonium latifolium", "Staude"], ["Linaria alpina", "Staude"], ["Linaria purpurea", "Staude"], ["Linum flavum", "Staude"], ["Linum perenne", "Staude"], ["Liquidambar styraciflua", "Baum"], ["Liriodendron tulipifera", "Baum"], ["Liriope muscari", "Staude"], ["Lonicera caprifolium", "Kletterpflanze"], ["Lonicera pileata", "Strauch"], ["Lonicera × purpusii", "Strauch"], ["Lonicera xylosteum", "Strauch"], ["Lupinus Cultivars", "Staude"], ["Luzula nivea", "Gras/Farn"], ["Luzula sylvatica", "Gras/Farn"], ["Lychnis × arkwrightii", "Staude"], ["Lychnis chalcedonica", "Staude"], ["Lychnis coronaria", "Staude"], ["Lychnis flos-cuculi", "Staude"], ["Lychnis viscaria", "Staude"], ["Lysimachia clethroides", "Staude"], ["Lysimachia thyrsiflora", "Wasserpflanze"], ["Lysimachia vulgaris", "Staude"], ["Macleaya cordata", "Staude"], ["Magnolia grandiflora", "Baum"], ["Magnolia × soulangeana", "Strauch"], ["Malus floribunda", "Baum"], ["Malva moschata", "Staude"], ["Matteuccia struthiopteris", "Gras/Farn"], ["Meconopsis cambrica", "Staude"], ["Mentha aquatica", "Staude"], ["Menyanthes trifoliata", "Wasserpflanze"], ["Metasequoia glyptostroboides", "Nadelgehölz"], ["Miltonia Cultivars", "Zimmerpflanze"], ["Mimulus luteus", "Staude"], ["Mimulus ringens", "Wasserpflanze"], ["Miscanthus × giganteus", "Gras/Farn"], ["Molinia arundinacea", "Gras/Farn"], ["Molinia caerulea", "Gras/Farn"], ["Monarda Cultivars", "Staude"], ["Muehlenbeckia axillaris", "Staude"], ["Myosotis palustris", "Staude"], ["Myriophyllum spicatum", "Wasserpflanze"], ["Narcissus poeticus", "Zwiebel/Knolle"], ["Neoregelia carolinae 'Tricolor'", "Zimmerpflanze"], ["Nepeta Cultivars", "Staude"], ["Nothofagus antarctica", "Strauch"], ["Nuphar lutea", "Wasserpflanze"], ["Nymphaea Cultivars", "Wasserpflanze"], ["Nymphoides peltata", "Wasserpflanze"], ["Oenothera fruticosa", "Staude"], ["Oenothera macrocarpa", "Staude"], ["Omphalodes verna", "Staude"], ["Onoclea sensibilis", "Gras/Farn"], ["Ophiopogon japonicus 'Minor'", "Staude"], ["Ophiopogon planiscapus 'Niger'", "Staude"], ["Origanum laevigatum 'Herrenhausen'", "Staude"], ["Origanum vulgare 'Compactum'", "Staude"], ["Osmanthus × burkwoodii", "Strauch"], ["Osmanthus heterophyllus", "Strauch"], ["Osmunda regalis", "Gras/Farn"], ["Pachira aquatica", "Zimmerpflanze"], ["Pachysandra terminalis", "Staude"], ["Paeonia officinalis", "Staude"], ["Paeonia suffruticosa", "Strauch"], ["Panicum virgatum", "Gras/Farn"], ["Papaver alpinum", "Staude"], ["Papaver nudicaule", "Staude"], ["Parrotia persica", "Baum"], ["Parthenocissus quinquefolia", "Kletterpflanze"], ["Pelargonium Grandiflorum-Gruppe", "Beet-/Balkonpflanze"], ["Pennisetum alopecuroides", "Gras/Farn"], ["Penstemon Cultivars", "Staude"], ["Pericallis × hybrida", "Zimmerpflanze"], ["Persicaria affinis 'Superba'", "Staude"], ["Persicaria amplexicaulis", "Staude"], ["Philadelphus 'Virginal'", "Strauch"], ["Philadelphus coronarius", "Strauch"], ["Phlomis russeliana", "Staude"], ["Phlox Douglasii-Gruppe", "Staude"], ["Phlox Maculata-Gruppe", "Staude"], ["Photinia × fraseri 'Red Robin'", "Strauch"], ["Phygelius capensis 'Coccineus'", "Staude"], ["Physostegia virginiana", "Staude"], ["Picea abies 'Nidiformis'", "Nadelgehölz"], ["Picea glauca 'Conica'", "Nadelgehölz"], ["Picea omorika", "Nadelgehölz"], ["Picea pungens 'Glauca Globosa'", "Nadelgehölz"], ["Pieris 'Forest Flame'", "Strauch"], ["Pilea cadierei", "Zimmerpflanze"], ["Pinus cembra", "Nadelgehölz"], ["Pinus parviflora 'Glauca'", "Nadelgehölz"], ["Pinus wallichiana", "Nadelgehölz"], ["Platycodon grandiflorus", "Staude"], ["Polemonium caeruleum", "Staude"], ["Polygonatum multiflorum", "Staude"], ["Polystichum aculeatum", "Gras/Farn"], ["Polystichum setiferum", "Gras/Farn"], ["Pontederia cordata", "Wasserpflanze"], ["Populus nigra 'Italica'", "Baum"], ["Potentilla 'Gibsons Scarlet'", "Staude"], ["Potentilla aurea", "Staude"], ["Potentilla megalantha", "Staude"], ["Potentilla nepalensis 'Miss Willmott'", "Staude"], ["Primula × bulleesiana", "Staude"], ["Primula denticulata", "Staude"], ["Primula elatior", "Staude"], ["Primula florindae", "Staude"], ["Primula japonica", "Staude"], ["Primula rosea", "Staude"], ["Primula vialii", "Staude"], ["Primula vulgaris", "Staude"], ["Prunella grandiflora", "Staude"], ["Prunus laurocerasus 'Caucasica'", "Strauch"], ["Prunus laurocerasus 'Otto Luyken'", "Strauch"], ["Prunus lusitanica", "Strauch"], ["Prunus padus", "Baum"], ["Pseudosasa japonica", "Gras/Farn"], ["Pulmonaria angustifolia 'Azurea'", "Staude"], ["Pulmonaria officinalis 'Sissinghurst White'", "Staude"], ["Pulmonaria rubra", "Staude"], ["Pulmonaria saccharata", "Staude"], ["Quercus rubra", "Baum"], ["Ranunculus lingua", "Wasserpflanze"], ["Raoulia australis", "Staude"], ["Rhamnus cathartica", "Strauch"], ["Rhododendron ferrugineum", "Strauch"], ["Rhododendron molle", "Strauch"], ["Rhododendron yakushimanum", "Strauch"], ["Ribes alpinum", "Strauch"], ["Robinia pseudoacacia 'Umbraculifera'", "Baum"], ["Rodgersia pinnata", "Staude"], ["Rosa rugosa", "Strauch"], ["Rudbeckia nitida", "Staude"], ["Ruta graveolens", "Staude"], ["Sagina subulata", "Staude"], ["Sagittaria sagittifolia", "Wasserpflanze"], ["Salix daphnoides", "Baum"], ["Salix helvetica", "Strauch"], ["Salix purpurea 'Nana'", "Strauch"], ["Salvia pratensis", "Staude"], ["Sambucus racemosa", "Strauch"], ["Sanguisorba minor", "Staude"], ["Santolina rosmarinifolia", "Staude"], ["Saponaria ocymoides 'Splendens'", "Staude"], ["Satureja montana", "Kraut/Gemüse"], ["Saxifraga Arendsii-Gruppe", "Staude"], ["Saxifraga paniculata", "Staude"], ["Saxifraga umbrosa 'Clarence Elliott'", "Staude"], ["Saxifraga × urbium", "Staude"], ["Scabiosa caucasica", "Staude"], ["Schoenoplectus lacustris", "Wasserpflanze"], ["Schoenoplectus lacustris 'Albescens'", "Wasserpflanze"], ["Schoenoplectus tabernaemontani", "Wasserpflanze"], ["Schoenoplectus tabernaemontani 'Zebrinus'", "Wasserpflanze"], ["Sedum acre", "Staude"], ["Sedum cauticola 'Lidakense'", "Staude"], ["Sedum hybridum 'Immergrünchen'", "Staude"], ["Sedum spathulifolium", "Staude"], ["Sedum spectabile", "Staude"], ["Sedum spurium", "Staude"], ["Sempervivum arachnoideum", "Staude"], ["Sequoiadendron giganteum", "Nadelgehölz"], ["Sesleria caerulea", "Gras/Farn"], ["Sidalcea Cultivars", "Staude"], ["Silene schafta 'Splendens'", "Staude"], ["Sorbus aria", "Baum"], ["Sparganium erectum", "Wasserpflanze"], ["Spiraea × cinerea 'Grefsheim'", "Strauch"], ["Spiraea japonica 'Little Princess'", "Strauch"], ["Stachys byzantina", "Staude"], ["Stachys macrantha 'Superba'", "Staude"], ["Stephanandra incisa 'Crispa'", "Strauch"], ["Stipa calamagrostis", "Gras/Farn"], ["Stipa tenuissima", "Gras/Farn"], ["Stratiotes aloides", "Wasserpflanze"], ["Styphnolobium japonicum", "Baum"], ["Symphoricarpos × chenaultii 'Hancock'", "Strauch"], ["Symphytum grandiflorum", "Staude"], ["Symphytum officinale", "Staude"], ["Syringa meyeri 'Palibin'", "Strauch"], ["Syringa × swegiflexa", "Strauch"], ["Tanacetum Coccineum-Gruppe", "Staude"], ["Taxus baccata 'Fastigiata Robusta'", "Nadelgehölz"], ["Taxus baccata 'Repandens'", "Nadelgehölz"], ["Teucrium × lucidrys", "Staude"], ["Thalictrum aquilegifolium", "Staude"], ["Thalictrum delavayi", "Staude"], ["Thymus × citriodorus", "Kraut/Gemüse"], ["Thymus longicaulis", "Staude"], ["Thymus praecox", "Staude"], ["Tiarella cordifolia", "Staude"], ["Tilia platyphyllos", "Baum"], ["Tolmiea menziesii", "Zimmerpflanze"], ["Tradescantia Andersoniana-Gruppe", "Staude"], ["Tricyrtis hirta", "Staude"], ["Trollius Cultivars", "Staude"], ["Trollius europaeus 'Superbus'", "Staude"], ["Tsuga canadensis", "Nadelgehölz"], ["Typha latifolia", "Wasserpflanze"], ["Typha minima", "Wasserpflanze"], ["Vaccinium corymbosum", "Strauch"], ["Verbascum nigrum", "Staude"], ["Verbascum phoeniceum", "Staude"], ["Verbena bonariensis", "Staude"], ["Veronica austriaca", "Staude"], ["Veronica longifolia 'Blauriesin'", "Staude"], ["Veronica prostrata", "Staude"], ["Veronica spicata", "Staude"], ["Veronicastrum virginicum", "Staude"], ["Viburnum opulus", "Strauch"], ["Viburnum plicatum", "Strauch"], ["Viburnum rhytidophyllum", "Strauch"], ["Vinca major", "Staude"], ["Vinca major 'Variegata'", "Staude"], ["Viola odorata", "Staude"], ["Viola sororia 'Albiflora'", "Staude"], ["Vitex agnus-castus", "Strauch"], ["Waldsteinia geoides", "Staude"], ["Waldsteinia ternata", "Staude"], ["Yucca filamentosa", "Staude"]]);
/* «×» und «x» in Kreuzungen sind derselbe Name: im Gedächtnis läuft alles unter der Schreibweise der Liste */
const laGleich = s => String(s).toLowerCase().replace(/\s*×\s*|\s+x\s+/g, " ").trim(), LA_WIE = new Map([...KATALOG.keys(), ...LISTE.map(x => x.la)].map(la => [laGleich(la), la])), BEKANNT = new Map([...KATALOG, ...LISTE.map(x => [x.la, x.typ])]), typVon = la => BEKANNT.get(la) || "", laKey = la => LA_WIE.get(laGleich(la)) || la;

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
/* Zweitmeinung (Texte): eine andere KI beantwortet dieselbe Frage. Zuerst ein anderes Cloudflare-Modell, sonst eine Reserve-KI (nicht dieselbe). */
async function zweiteAntwort(env, prompt, ohneM, ohneKi, art) {
  for (const m of FREE_MODELS) {
    if (m === ohneM) continue;
    try {
      const r = m.includes("gpt-oss") ? await env.AI.run(m, { input: prompt, reasoning: { effort: "medium" } }) : await env.AI.run(m, { messages: [{ role: "user", content: prompt }], max_tokens: 900, temperature: 0.1 });
      const t = textOf(r);
      if (t) { const st = gedaechtnis(env); if (st) try { await st.text({ art, cfOk: true }); } catch (e) {} return t; }
    } catch (e) { if (isLimit(e)) break; }
  }
  const st = gedaechtnis(env); if (!st) return null;
  try { const t = await st.text({ art, prompt, ohne: ohneKi || "" }); return t && t.text || null; } catch (e) { return null; }
}
/* Zwei Antworten vergleichen: was die zwei KIs verschieden sagen, bleibt leer (lieber leer als falsch) und wird genannt */
function vergleichAngaben(a, b) {
  const out = { ...a }, unsicher = [], f = x => aiFold(String(x || "")), schnitt = (x, y) => (x || []).filter(v => (y || []).includes(v));
  if (a.typ && b.typ && a.typ !== b.typ) { out.typ = ""; unsicher.push("Pflanzenart"); }
  if (a.laub && b.laub && f(a.laub) !== f(b.laub)) { out.laub = ""; unsicher.push("Laub"); }
  if ((a.farben || []).length && (b.farben || []).length) { out.farben = schnitt(a.farben, b.farben); if (!out.farben.length) unsicher.push("Blütenfarbe"); }
  if ((a.tags || []).length && (b.tags || []).length) out.tags = schnitt(a.tags, b.tags);
  if (a.st && b.st) { out.st = [...a.st].filter(c => b.st.includes(c)).join(""); if (!out.st) unsicher.push("Standort"); }
  const mon = (x, y) => Math.min(Math.abs(x - y), 12 - Math.abs(x - y));
  if (a.bluete && b.bluete && (mon(a.bluete[0], b.bluete[0]) > 1 || mon(a.bluete[1], b.bluete[1]) > 1)) { out.bluete = null; unsicher.push("Blütezeit"); }
  const hm = h => { const t = String(h || "").split("×")[0], u = (t.match(/(cm|m)\b/g) || []).pop(), n = (t.match(/\d+(?:,\d+)?/g) || []).map(x => +x.replace(",", ".")); return u && n.length ? Math.max(...n) * (u === "cm" ? .01 : 1) : 0; };
  const x = hm(a.hoehe), y = hm(b.hoehe); if (x && y && Math.max(x, y) / Math.min(x, y) > 2) { out.hoehe = ""; unsicher.push("Wuchs"); }
  if (a.de && b.de && f(a.de) !== f(b.de) && !(out.syn || []).some(v => f(v) === f(b.de)) && (out.syn || []).length < 3) out.syn = [...(out.syn || []), b.de];
  return { ...out, unsicher, zwei: true };
}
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
      if (o && filled(o) > filled(best)) { best = o; best._m = m; }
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
  const hol = x => fetch(x, { headers: { "user-agent": "Pflanzenkenntnisse-Lernseite/1.0 (Gaertner-Ausbildung)" }, cf: { cacheTtl: 86400, cacheEverything: true } });
  let r = await hol(u);
  /* Wikimedia-Bildserver überlastet (429/503) bei dieser Grösse: einmal eine andere Grösse versuchen */
  if (!r.ok && /^https:\/\/(thumb|upload)\.wikimedia\.org\/.*\/\d+px-/.test(u)) { const w = /\/330px-/.test(u) ? 960 : 330; r = await hol(u.replace(/\/\d+px-/, "/" + w + "px-")); }
  if (!r.ok) return null;
  const ct = (r.headers.get("content-type") || "").split(";")[0].trim();
  if (!/^image\/(jpeg|png|webp)$/.test(ct)) return null;
  const buf = await r.arrayBuffer();
  if (buf.byteLength > 1500000) return null;
  return `data:${ct};base64,${b64(buf)}`;
}
/* liess sich ein Foto nicht laden: gibt es die Adresse wirklich nicht mehr (gelöscht), oder ist nur der Server überlastet? */
async function fotoGibtsNicht(u) { try { const r = await fetch(u, { method: "HEAD", headers: { "user-agent": "Pflanzenkenntnisse-Lernseite/1.0 (Gaertner-Ausbildung)" } }); return r.status === 404 || r.status === 410; } catch (e) { return false; } }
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
/* Foto-Gedächtnis (eine Instanz für alle Seiten); null wenn nicht gebunden */
const gedaechtnis = env => env.FOTOS ? env.FOTOS.get(env.FOTOS.idFromName("alle")) : null;
/* Cloudflare-Text gelungen → zählen; Limit → Reserve-KIs im Gedächtnis fragen. Fehler im Gedächtnis stören die Antwort nie. */
async function textReserve(env, ctx, art, prompt, cfErr) {
  const st = gedaechtnis(env); if (!st) return null;
  if (!cfErr) { const p = st.text({ art, cfOk: true }).catch(() => null); if (ctx && ctx.waitUntil) ctx.waitUntil(p); return null; }
  if (!isLimit(cfErr)) return null;
  try { const t = await st.text({ art, prompt, cfFehler: String(cfErr && cfErr.message || cfErr).slice(0, 120) }); cfErr.warte = t && t.warte || 0; return t && t.text ? t : null; } catch (e) { return null; }
}
/* Fehler einer KI an die Seite melden: 429 = Limit. Mit retry-after, wenn gleich wieder eine frei ist (dann wartet die Seite und fragt von selber nochmals). */
const kiAntwortFehler = e => new Response(String(e && e.message || e).slice(0, 200), { status: isLimit(e) ? 429 : 502, headers: { "cache-control": "no-store", ...(e && e.warte ? { "retry-after": String(e.warte) } : {}) } });
async function pruefen(req, env, ctx) {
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
    let o = null, vonCf = false, oM = null, oKi = null;
    if (env.ANTHROPIC_API_KEY) { try { o = chkNorm(await askClaude(env, prompt), f, p, facts); } catch (e) { o = null; } }
    let last = null;
    if (!o) for (const m of FREE_MODELS.slice(0, 2)) {
      try {
        const r = m.includes("gpt-oss")
          ? await env.AI.run(m, { input: prompt, reasoning: { effort: "high" } })
          : await env.AI.run(m, { messages: [{ role: "user", content: prompt }], max_tokens: 700, temperature: 0.1 });
        o = chkNorm(pickObj(textOf(r)), f, p, facts); if (o) { last = null; vonCf = true; oM = m; break; }
      } catch (e) { last = e; }
    }
    if (o && vonCf) await textReserve(env, ctx, "pruefen", null, null);
    if (!o && last) { const t = await textReserve(env, ctx, "pruefen", prompt, last); if (t && t.text) { o = chkNorm(pickObj(t.text), f, p, facts); oKi = t.von; } if (!o) throw last; }
    /* Zweitmeinung: nur wenn zwei KIs dasselbe sagen, gilt das Urteil; sonst «unsicher» mit beiden Gründen */
    if (o) {
      const t2 = await zweiteAntwort(env, prompt, oM, oKi, "pruefen"), o2 = t2 ? chkNorm(pickObj(t2), f, p, facts) : null;
      if (!o2) o = { ...o, allein: true };
      else if (o.urteil === o2.urteil && JSON.stringify(o.vorschlag) === JSON.stringify(o2.vorschlag)) o = { ...o, zwei: true };
      else o = { urteil: "unsicher", vorschlag: null, has: false, zwei: true, grund: `Die zwei KIs sind sich nicht einig. Erste KI: ${o.urteil}${o.grund ? " – " + o.grund : ""}. Zweite KI: ${o2.urteil}${o2.grund ? " – " + o2.grund : ""}.`.slice(0, 700) };
    }
    return Response.json(o || { urteil: "unsicher", vorschlag: null, has: false, grund: "" }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    const m = String(e && e.message || e);
    return new Response(m.slice(0, 200), { status: /limit|quota|429|neuron/i.test(m) ? 429 : 502 });
  }
}
/* ---- Josuas Lerndokus sind privat: nur für sein eigenes Konto. Nach der Anmeldung schickt der Browser das Firebase-Token einmal an
   /api/pw-zugang. Der Worker prüft es (Signatur von Google, Projekt, Ablauf, richtiges Konto) und setzt ein Cookie, das nur für
   /pflanzenwerk/ gilt und 7 Tage hält. Ohne gültiges Cookie gibt es die Lerndokus nicht (404). Die Programme im Ordner bleiben frei. ---- */
const PW_PROJEKT = "pflanzenwerk-2e630", PW_BESITZER = ["oOIIjFSQWzRNFCUQQB5MEmVrtPE3"];
const PW_PRIVAT = /^\/pflanzenwerk\/(liste\.json$|[^/]+\/)/;
let PW_KEYS = null, PW_KEYS_T = 0;
const pwB64 = s => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/") + "===".slice((String(s).length + 3) % 4)), c => c.charCodeAt(0));
async function pwSchluessel(neu) {
  if (!neu && PW_KEYS && Date.now() - PW_KEYS_T < 36e5) return PW_KEYS;
  const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
  const j = await r.json(), L = Array.isArray(j && j.keys) ? j.keys : []; if (!L.length) throw new Error("keine Schlüssel von Google");
  PW_KEYS = L; PW_KEYS_T = Date.now(); return PW_KEYS;
}
async function pwTokenPruefen(tok) {
  const t = String(tok || "").split("."); if (t.length !== 3 || tok.length > 4000) return null;
  const td = x => JSON.parse(new TextDecoder().decode(pwB64(x))), kopf = td(t[0]), daten = td(t[1]);
  if (kopf.alg !== "RS256") return null;
  let jwk = (await pwSchluessel()).find(k => k.kid === kopf.kid);
  if (!jwk && Date.now() - PW_KEYS_T > 6e4) jwk = (await pwSchluessel(true)).find(k => k.kid === kopf.kid);   /* Google hat gewechselt */
  if (!jwk) return null;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, pwB64(t[2]), new TextEncoder().encode(t[0] + "." + t[1]));
  const jetzt = Date.now() / 1000;
  if (!ok || daten.aud !== PW_PROJEKT || daten.iss !== "https://securetoken.google.com/" + PW_PROJEKT || !(daten.exp > jetzt) || !(daten.iat <= jetzt + 300) || !daten.sub) return null;
  return String(daten.sub);
}
async function pwHmac(env, text) {
  const g = env.PW_GEHEIM || env.GROQ_API_KEY || env.COHERE_API_KEY || env.ZAI_API_KEY; if (!g) return null;
  const k = await crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", new TextEncoder().encode("pw-zugang|" + g)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function pwDarf(req, env) {
  const c = (req.headers.get("cookie") || "").split(/;\s*/).find(x => x.startsWith("pkpw="));
  if (c) { const [bis, sig] = c.slice(5).split("."); if (+bis > Date.now() && sig) { const h = await pwHmac(env, "pw|" + bis); if (h && h === sig) return true; } }
  /* Besucher mit gültigem Freigabe-Code dürfen die Lerndokus lesen */
  const be = await fgBesucher(req, env); return !!be && be.name === "freigabe";   /* nur Josuas eigener Code */
}
const PW_WEG = "pkpw=; Max-Age=0; Path=/pflanzenwerk/; HttpOnly; Secure; SameSite=Strict";
async function pwZugang(req, env) {
  if (req.method === "DELETE") return new Response(null, { status: 204, headers: { "set-cookie": PW_WEG } });
  let tok = ""; try { tok = String((await req.json()).token || ""); } catch (e) {}
  let uid = null; try { uid = await pwTokenPruefen(tok); } catch (e) {}
  if (!uid || !PW_BESITZER.includes(uid)) return Response.json({ ok: false }, { status: 403, headers: { "set-cookie": PW_WEG, "cache-control": "no-store" } });
  const bis = Date.now() + 7 * 864e5, sig = await pwHmac(env, "pw|" + bis);
  if (!sig) return Response.json({ ok: false }, { status: 503 });
  return Response.json({ ok: true }, { headers: { "cache-control": "no-store", "set-cookie": `pkpw=${bis}.${sig}; Max-Age=604800; Path=/pflanzenwerk/; HttpOnly; Secure; SameSite=Strict` } });
}
async function pwDatei(req, env) {
  if (!(await pwDarf(req, env))) return new Response("Nicht gefunden", { status: 404, headers: { "cache-control": "no-store" } });
  const r = await env.ASSETS.fetch(req), a = new Response(r.body, r);
  a.headers.set("cache-control", "private, no-store"); return a;
}
/* ---- Seitenaufrufe (über den Offline-Speicher der Seite kommt der Abruf als «empty», aber mit Accept text/html): nur die Seite selber (kein Bild, kein Skript), keine Bots. Besucher pro Tag über ein Cookie, das nur das Datum enthält. ---- */
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|curl|wget|python|headless|lighthouse/i;
async function seitenAufruf(req, env, ctx) {
  const r = await env.ASSETS.fetch(req), dest = req.headers.get("sec-fetch-dest") || "";
  const istSeite = r.status === 200 && (dest === "document" || ((!dest || dest === "empty") && /text\/html/i.test(req.headers.get("accept") || ""))) && !BOT.test(req.headers.get("user-agent") || "");
  if (!istSeite) return r;
  const tag = new Date().toISOString().slice(0, 10), neu = !(req.headers.get("cookie") || "").split(/;\s*/).includes("pkb=" + tag);
  const st = gedaechtnis(env);
  if (st) ctx.waitUntil(Promise.resolve().then(() => st.aufruf(SEITE, neu)).catch(() => {}));
  if (!neu) return r;
  const a = new Response(r.body, r);
  a.headers.append("set-cookie", `pkb=${tag}; Max-Age=172800; Path=/; SameSite=Lax; Secure`);
  return a;
}
/* ---- Pflanzenwerk: Welche Pflanzen aus der eigenen Liste kommen in einer Lerndoku vor? Nur Pflanzen, die zwei KIs nennen, werden vorgeschlagen.
   Der Mensch entscheidet: die Seite zeigt den Vorschlag nur an, nichts wird von selbst hinzugefügt. ---- */
const pwRein = (x, n) => String(x || "").replace(/[\u0000-\u001f<>]+/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
/* Workers AI gibt JSON manchmal schon als Objekt zurück, und Nummern kommen auch als Text («3»).
   Antwort: {"pflanzen":[{"nr":3,"grund":"…"}]} oder älter {"nr":[…]} oder nur eine Liste. Ergebnis: {nrs:[…], gr:{nr:grund}} */
/* Name aus der Antwort einer Pflanze der Liste zuordnen (botanisch oder deutsch, Gross/klein und Akzente egal) */
function pwNamenIndex(kand) {
  const f = x => aiFold(String(x || "")).replace(/[^a-z0-9]+/g, " ").trim(), m = new Map();
  kand.forEach((k, i) => { for (const n of [k.la, k.de]) { const a = f(n); if (a && !m.has(a)) m.set(a, i + 1); } });
  return n => { const a = f(n); if (!a) return 0; if (m.has(a)) return m.get(a);
    if (a.length >= 6) for (const [b, i] of m) if (b.length >= 6 && (b.startsWith(a + " ") || a.startsWith(b + " "))) return i;
    return 0; };
}
function pwAntwort(t, max, kand) {
  let o = t && typeof t === "object" ? t : pickJson(t);
  if (!o && typeof t === "string") { const a = t.indexOf("["), b = t.lastIndexOf("]"); if (a >= 0 && b > a) try { o = { nr: JSON.parse(t.slice(a, b + 1)) }; } catch (e) {} }
  const roh = Array.isArray(o) ? o : o && Array.isArray(o.pflanzen) ? o.pflanzen : o && Array.isArray(o.nr) ? o.nr : null;
  if (!roh) return null;
  const nrs = [], gr = {}, zahl = n => typeof n === "string" && /^\s*\d+\s*$/.test(n) ? +n : n, idx = kand ? pwNamenIndex(kand) : null;
  for (const x of roh) {
    const nm = x && typeof x === "object" ? x.name || x.la : typeof x === "string" && !/^\s*\d+\s*$/.test(x) ? x : null;
    const n = nm && idx ? idx(nm) : zahl(x && typeof x === "object" ? x.nr : x);
    if (!Number.isInteger(n) || n < 1 || n > max || nrs.includes(n)) continue;
    nrs.push(n); if (x && typeof x === "object" && x.grund) gr[n] = pwRein(x.grund, 90);
  }
  return { nrs, gr };
}
function pwNummern(t, max) { const a = pwAntwort(t, max); return a ? a.nrs : null; }
async function pwFrage(env, m, prompt, denk = "medium") {
  const r = m.includes("gpt-oss") ? await env.AI.run(m, { input: prompt, reasoning: { effort: denk } }) : await env.AI.run(m, { messages: [{ role: "user", content: prompt }], max_tokens: 1400, temperature: 0.1 });
  return r && typeof r.response === "object" && r.response ? r.response : textOf(r);
}
/* Ab und zu braucht eine Gratis-KI über eine Minute. Darum fragt es nach `nach` ms die nächste dazu und nimmt die erste brauchbare Antwort.
   versuch(m) gibt das geprüfte Ergebnis oder null. Zurück kommt { m, wert } oder { fehler } (ein Limit geht vor anderen Fehlern). */
function ersteKi(modelle, versuch, nach = 20000) {
  return new Promise(fertig => {
    let i = 0, offen = 0, fehler = null, uhr = null, zu = false;
    const weiter = () => {
      clearTimeout(uhr); if (zu) return;
      if (i >= modelle.length) { if (!offen) { zu = true; fertig({ fehler }); } return; }
      const m = modelle[i++]; offen++; uhr = setTimeout(weiter, nach);
      versuch(m).then(wert => { offen--; if (zu) return; if (wert) { zu = true; clearTimeout(uhr); fertig({ m, wert }); } else weiter(); },
        e => { offen--; if (!fehler || !isLimit(fehler)) fehler = e; weiter(); });
    };
    weiter();
  });
}
/* Hintergrund aus Wikipedia zum Thema der Lerndoku (kurz, höchstens 4 Sekunden) */
async function pwWiki(thema) {
  try {
    const zeit = new Promise(r => setTimeout(() => r(null), 4000)), q = encodeURIComponent(thema);
    const holen = async () => {
      const s = await wkJson(`https://de.wikipedia.org/w/api.php?action=query&list=search&srsearch=${q}&srlimit=1&format=json`);
      const titel = s && s.query && s.query.search && s.query.search[0] && s.query.search[0].title; if (!titel) return null;
      const e = await wkJson(`https://de.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&titles=${encodeURIComponent(titel)}&format=json`);
      const p = e && e.query && e.query.pages ? Object.values(e.query.pages)[0] : null;
      return p && p.extract ? pwRein(p.extract, 1500) : null;
    };
    return await Promise.race([holen(), zeit]);
  } catch (e) { return null; }
}
async function pwVorschlag(req, env, ctx) {
  let b = {}; try { b = await req.json(); } catch (e) {}
  const name = pwRein(b.name, 120), text = pwRein(b.text, 7000);
  const kand = (Array.isArray(b.kand) ? b.kand : []).slice(0, 800).map(k => ({ id: pwRein(k && k.id, 60), la: pwRein(k && k.la, 80), de: pwRein(k && k.de, 80), typ: pwRein(k && k.typ, 40), info: pwRein(k && k.info, 60) })).filter(k => k.id && (k.la || k.de));
  if (text.length < 20 || !kand.length) return new Response("Ungültig", { status: 400 });
  const wiki = await pwWiki(name.replace(/\(.*?\)/g, "").trim());
  const prompt = `Du hilfst einem Gärtner-Lernenden (Gärtner EFZ, Schweiz). Unten ist seine Lerndokumentation «${name}» und eine nummerierte Liste seiner Pflanzen, jeweils mit der Art der Pflanze.
Wähle die Pflanzen aus der Liste, die zu dieser Arbeit gehören:
- Pflanzen, die im Text genannt werden (auch mit deutschem Namen oder als Gattung),
- und Pflanzen, bei denen diese Arbeit im Gärtnerbetrieb typischerweise wirklich gemacht wird (Beispiel: bei «Überwintern» die Kübelpflanzen, die nicht winterhart sind; bei «Pinzieren» Pflanzen, die man pinziert).
Nutze dein Fachwissen, die Art der Pflanze und den Hintergrund. Nimm nur Pflanzen, die wirklich passen, höchstens 40. Gib zu jeder Pflanze einen kurzen Grund (höchstens 8 Wörter, Deutsch).
Schreib bei jeder Pflanze den botanischen Namen genau so, wie er in der Liste steht.
Antworte nur mit JSON: {"pflanzen":[{"name":"botanischer Name aus der Liste","grund":"…"}]}. Keine anderen Wörter.
${wiki ? `\nHINTERGRUND (Wikipedia):\n${wiki}\n` : ""}
TEXT DER LERNDOKU:
${text}

PFLANZEN:
${kand.map(k => `- ${k.la}${k.de ? " (" + k.de + ")" : ""}${k.typ ? " – " + k.typ : ""}${k.info ? ", " + k.info : ""}`).join("\n")}`;
  const kopf = { headers: { "cache-control": "no-store" } }, ids = l => l.map(n => kand[n - 1].id);
  try {
    let a = null, aM = null, aKi = null, last = null;
    const e1 = await ersteKi(FREE_MODELS.slice(0, 2), async m => pwAntwort(await pwFrage(env, m, prompt), kand.length, kand), 25000);
    if (e1.wert) { a = e1.wert; aM = e1.m; } else last = e1.fehler;
    if (!a && last) { const t = await textReserve(env, ctx, "angaben", prompt, last); if (t && t.text) { a = pwAntwort(t.text, kand.length, kand); aKi = t.von; } if (!a) throw last; }
    if (!a) return Response.json({ ids: [], grund: "Die KI hat keine brauchbare Antwort gegeben." }, kopf);
    /* Prüfen: eine andere KI geht jede vorgeschlagene Pflanze streng durch. Nur was sie bestätigt, wird angehakt. */
    const vor = a.nrs.map(n => kand[n - 1]);
    const pPrompt = `Du prüfst streng die Pflanzenvorschläge für die Lerndokumentation «${name}» eines Gärtner-Lernenden (Gärtner EFZ, Schweiz).
Für jede Pflanze: Wird genau diese Arbeit im Gärtnerbetrieb bei dieser Pflanze wirklich und üblicherweise gemacht, oder wird die Pflanze im Text ausdrücklich genannt? Nur dann ok:true.
Sei streng und denk an die Art der Pflanze. Beispiele für ok:false: einjährige Sommerflor- oder Beetpflanzen beim Überwintern; Gehölze, die nie pinziert werden; Pflanzen, die zwar zum Thema passen könnten, aber nichts mit dieser Arbeit zu tun haben.
Antworte nur mit JSON: {"pflanzen":[{"name":"botanischer Name","ok":true oder false,"grund":"höchstens 8 Wörter"}]}.
${wiki ? `\nHINTERGRUND (Wikipedia):\n${wiki}\n` : ""}
TEXT (Anfang):
${text.slice(0, 3500)}

VORSCHLÄGE:
${vor.map((k, i) => `- ${k.la}${k.de ? " (" + k.de + ")" : ""}${k.typ ? " – " + k.typ : ""}${a.gr[a.nrs[i]] ? ": " + a.gr[a.nrs[i]] : ""}`).join("\n")}`;
    const pruef = r => {
      let o = r && typeof r === "object" ? r : pickJson(r); if (!o && typeof r === "string") { const x = pwAntwort(r, kand.length, kand); return x ? { ja: x.nrs, gr: x.gr } : null; }
      const roh = Array.isArray(o) ? o : o && Array.isArray(o.pflanzen) ? o.pflanzen : o && Array.isArray(o.nr) ? o.nr : null; if (!roh) return null;
      const idx = pwNamenIndex(kand), ja = [], gr = {};
      for (const x of roh) {
        const nm = x && typeof x === "object" ? x.name || x.la : x, n = typeof nm === "string" && !/^\s*\d+\s*$/.test(nm) ? idx(nm) : +(x && typeof x === "object" ? x.nr : x) || 0;
        if (!n || n > kand.length) continue;
        if (x && typeof x === "object" && x.ok === false) continue;
        ja.push(n); if (x && typeof x === "object" && x.grund) gr[n] = pwRein(x.grund, 90);
      }
      return { ja, gr };
    };
    let b2 = null;
    if (vor.length) {
      b2 = (await ersteKi(FREE_MODELS.filter(m => m !== aM), async m => pruef(await pwFrage(env, m, pPrompt)), 25000)).wert || null;
      if (!b2) { const st = gedaechtnis(env); if (st) try { const t = await st.text({ art: "angaben", prompt: pPrompt, ohne: aKi || "" }); if (t && t.text) b2 = pruef(t.text); } catch (e) {} }
    }
    /* im Text genannt (Name kommt im Text vor), aber nicht bestätigt: extra zeigen, nicht angehakt */
    const T = " " + aiFold(text).replace(/[^a-z0-9]+/g, " ") + " ", w = x => aiFold(String(x || "")).replace(/[^a-z0-9]+/g, " ").trim();
    const imText = n => { const k = kand[n - 1], la = w(k.la).split(" "), de = w(k.de); return (la.length >= 2 && T.includes(" " + la.slice(0, 2).join(" ") + " ")) || (de.length >= 5 && T.includes(" " + de)); };
    const gruende = {};
    if (!b2) {
      for (const [n, g] of Object.entries(a.gr)) gruende[kand[n - 1].id] = g;
      return Response.json({ ids: [], ungeprueft: ids(a.nrs), imText: ids(kand.map((_, i) => i + 1).filter(n => imText(n) && !a.nrs.includes(n))), gruende, grund: "Gerade ist keine zweite KI zum Prüfen frei. Die Vorschläge sind ungeprüft – hake nur an, was sicher stimmt." }, kopf);
    }
    const ja = a.nrs.filter(n => b2.ja.includes(n));
    for (const n of ja) gruende[kand[n - 1].id] = b2.gr[n] || a.gr[n] || "";
    const it = kand.map((_, i) => i + 1).filter(n => imText(n) && !ja.includes(n));
    return Response.json({ ids: ids(ja), imText: ids(it), vielleicht: [], gruende, zwei: true, wiki: !!wiki }, kopf);
  } catch (e) {
    return kiAntwortFehler(e);
  }
}
/* ---- «Mich abfragen»: Prüfungsfragen zu einer Lerndoku. Eine KI schreibt Frage, Antwort und dazu den Satz aus dem Text, in dem die Antwort steht.
   Der Server vertraut ihr nicht: Der Satz muss im Text stehen (es wird immer der echte Satz zurückgegeben), jede Zahl der Antwort auch,
   und mindestens die Hälfte der wichtigen Wörter. So kann die KI nichts erfinden, was nicht in der Lerndoku steht. ---- */
const frNorm = x => aiFold(String(x || "")).replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim();
const FR_FUELL = new Set("aber alle allem allen aller alles also andere anderen auch beim dabei dadurch damit dann darauf dass dazu denn deren deshalb dessen diese diesem diesen dieser dieses doch dort durch eher eine einem einen einer eines etwa etwas haben hier immer jede jedem jeden jeder kann kein keine keinen koennen konnen man mehr meist muss mussen nach nicht noch oder ohne sehr sein sich sind sodass soll sollte sonst statt uber unter viel viele vom von vor weil wenn werden wird wurde zudem zum zur zwischen".split(" "));
function fragenPruefen(roh, text, alt) {
  const saetze = text.split(/(?<=[.!?])\s+|\n+/).map(x => x.replace(/^#+\s*/, "").trim()).filter(x => frNorm(x).length >= 8);
  const N = saetze.map(x => new Set(frNorm(x).split(" "))), schon = new Set(alt.map(frNorm)), out = [];
  for (const x of roh) {
    if (!x || typeof x !== "object") continue;
    const ss = t => t.replace(/ß/g, "ss"), f = ss(pwRein(x.frage, 220)), a = ss(pwRein(x.antwort, 320)), nf = frNorm(f), na = frNorm(a), q = frNorm(x.satz).split(" ").filter(Boolean);
    if (f.length < 10 || !/\?$/.test(f) || !na || q.length < 3 || schon.has(nf)) continue;
    /* der Satz im Text, der am besten zum abgeschriebenen passt */
    let best = -1, wert = 0; N.forEach((S, i) => { let g = 0; for (const w of q) if (S.has(w)) g++; const p = g / q.length + g / S.size / 100; if (p > wert) { wert = p; best = i; } });
    if (best < 0 || wert < .8) continue;
    /* ganzer Beleg: der Satz und seine Nachbarn (die Antwort steht manchmal im Satz davor oder danach) */
    const um = " " + frNorm(saetze.slice(Math.max(0, best - 1), best + 2).join(" ")) + " ";
    if ((na.match(/\d+/g) || []).some(z => !um.includes(" " + z + " "))) continue;
    const W = na.split(" ").filter(w => w.length > 3 && !FR_FUELL.has(w) && !/^\d+$/.test(w)), da = W.filter(w => um.includes(w.slice(0, Math.max(4, w.length - 2)))).length;
    if (W.length && da / W.length < .5) continue;
    schon.add(nf); out.push({ f, a, s: saetze[best].slice(0, 400) });
  }
  return out;
}
async function pwFragen(req, env, ctx) {
  let b = {}; try { b = await req.json(); } catch (e) {}
  const name = pwRein(b.name, 120), text = String(b.text || "").replace(/[<>\u0000-\u0009\u000b-\u001f]+/g, " ").replace(/ +/g, " ").slice(0, 9000).trim(), n = Math.min(10, Math.max(3, Math.floor(+b.n) || 8));
  const alt = (Array.isArray(b.alt) ? b.alt : []).slice(-60).map(x => pwRein(x, 160)).filter(Boolean);
  if (text.length < 150) return new Response("Ungültig", { status: 400 });
  const prompt = `Du bist Prüfungsexperte für Gärtnerinnen und Gärtner EFZ in der Schweiz. Unten steht ein Teil der Lerndokumentation «${name}» eines Lernenden. Er will sich damit auf die Abschlussprüfung vorbereiten.
Schreib ${n} Fragen zu diesem Text, so wie sie an der mündlichen Prüfung gestellt werden.
- Jede Frage lässt sich allein mit dem Text beantworten. Erfinde nichts dazu.
- Frag nach dem Wichtigen: warum etwas gemacht wird, wie, wann, wie viel, welche Fehler passieren, was für die Sicherheit gilt. Nicht nach Nebensachen, nicht nach dem Aufbau des Textes.
- Keine Ja/Nein-Fragen. Jede Frage ist für sich allein verständlich und endet mit einem Fragezeichen.
- Die Antwort ist kurz (höchstens 25 Wörter) und sagt nur, was gefragt ist, in einfachem, fehlerfreiem Deutsch, Schweizer Schreibweise ohne ß.
- Die Antwort darf nicht schon in der Frage stehen.
- «satz» ist der Satz aus dem Text, in dem die Antwort steht, Wort für Wort abgeschrieben, auch wenn er Schreibfehler hat.
${alt.length ? `Diese Fragen gibt es schon, stell andere:\n${alt.map(x => "- " + x).join("\n")}\n` : ""}Antworte nur mit JSON: {"fragen":[{"frage":"…","antwort":"…","satz":"…"}]}. Keine anderen Wörter.

TEXT:
${text}`;
  const kopf = { headers: { "cache-control": "no-store" } }, liste = x => { const o = x && typeof x === "object" ? x : pickJson(x); return Array.isArray(o) ? o : o && Array.isArray(o.fragen) ? o.fragen : []; };
  try {
    let F = [], last = null, da = false;
    const e1 = await ersteKi(FREE_MODELS, async m => { const l = fragenPruefen(liste(await pwFrage(env, m, prompt)), text, alt); da = true; return l.length ? l : null; }, 35000);
    if (e1.wert) F = e1.wert; else last = e1.fehler;
    if (da) textReserve(env, ctx, "fragen", prompt);   /* nur zählen, für die KI-Übersicht */
    if (!F.length && last) { const t = await textReserve(env, ctx, "fragen", prompt, last); if (t && t.text) { da = true; F = fragenPruefen(liste(t.text), text, alt); } }
    if (!F.length && !da) throw last;
    return Response.json(F.length ? { fragen: F.slice(0, n) } : { fragen: [], grund: "Die KI hat zu diesem Teil keine brauchbare Frage gefunden." }, kopf);
  } catch (e) { return kiAntwortFehler(e); }
}
/* ---- Rechtschreibung prüfen (Lerndoku bearbeiten). Eine KI sucht Fehler, eine andere bestätigt jede Korrektur.
   Der Server lässt nur kleine Änderungen durch, an einer Stelle, die es genau einmal gibt: Die KI darf keine Sätze umschreiben. Übernommen wird erst, was Josua antippt. ---- */
function abstand(a, b) {
  let v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(v[j] + 1, n[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); v = n; }
  return v[b.length];
}
/* Kleine Korrektur: Satzzeichen, gross und klein, zusammen oder getrennt, ein paar Buchstaben in einem Wort, ein doppeltes Wort weg oder ein kurzes dazu.
   Verneinungen und Zahlen bleiben immer. Alles andere wäre umgeschrieben. */
function kleineKorrektur(f, k) {
  const w = x => x.toLowerCase().split(/\s+/).map(y => y.replace(/[^\p{L}\d%°]+/gu, "")).filter(Boolean), nein = x => (x.toLowerCase().match(/\b(nicht|nichts|nie|niemals|kein\w*|ohne)\b/g) || []).length, zahl = x => (x.match(/\d+/g) || []).join();
  if (nein(f) !== nein(k) || zahl(f) !== zahl(k)) return false;
  const alle = w(f), A = w(f), B = w(k);
  while (A.length && B.length && A[0] === B[0]) { A.shift(); B.shift(); }
  while (A.length && B.length && A[A.length - 1] === B[B.length - 1]) { A.pop(); B.pop(); }
  if (A.join("") === B.join("")) return true;
  if (A.length === B.length) return A.length < 5 && A.every((x, i) => { const d = abstand(x, B[i]); return d <= 3 || d <= Math.max(x.length, B[i].length) * .3; });
  if (A.length === 1 && !B.length) return alle.filter(x => x === A[0]).length > 1;
  return !A.length && B.length === 1 && B[0].length < 6;
}
function korrekturenPruefen(roh, A) {
  const T = new Map(A.map(x => [x.n, x.t])), belegt = new Map(), out = [];
  for (const x of roh) {
    if (!x || typeof x !== "object") continue;
    const t = T.get(+x.nr), f = String(x.falsch || "").replace(/\s+/g, " ").trim(), k = pwRein(x.richtig, 260), g = pwRein(x.grund, 60).replace(/ß/g, "ss");
    if (!t || f.length < 2 || f.length > 240 || !k || k === f || /ß/.test(k)) continue;
    const p = t.indexOf(f); if (p < 0 || t.indexOf(f, p + 1) >= 0) continue;
    if (!kleineKorrektur(f, k)) continue;   /* umgeschrieben statt korrigiert */
    const B = belegt.get(+x.nr) || []; if (B.some(([a, b]) => p < b && p + f.length > a)) continue;
    B.push([p, p + f.length]); belegt.set(+x.nr, B); out.push({ n: +x.nr, f, r: k, g });
  }
  return out;
}
async function pwKorrektur(req, env, ctx) {
  let b = {}; try { b = await req.json(); } catch (e) {}
  const A = []; let n = 0;
  for (const x of (Array.isArray(b.absaetze) ? b.absaetze : []).slice(0, 400)) { const t = pwRein(x && x.t, 1500), i = Math.floor(+(x && x.n)); if (t.length < 8 || !(i >= 0) || A.some(y => y.n === i)) continue; if (n + t.length > 6500) break; n += t.length; A.push({ n: i, t }); }
  if (!A.length) return new Response("Ungültig", { status: 400 });
  const prompt = `Du bist Korrektor für Deutsch in der Schweiz. Unten stehen nummerierte Absätze aus der Lerndokumentation eines Gärtner-Lernenden.
Geh jeden Absatz Satz für Satz durch und such alle echten Fehler: Tippfehler, Nomen klein geschrieben, fehlendes Komma vor Nebensätzen (weil, damit, dass, wenn, sonst …), «das» und «dass», «man» und «mann», falsche Endungen, doppelte oder fehlende Wörter.
- Ändere nie den Stil, die Wortwahl oder den Inhalt. Was richtig ist, bleibt, auch wenn man es schöner sagen könnte.
- Schweizer Schreibweise: immer «ss», nie das scharfe S.
- Pflanzennamen, Fachwörter, Produktnamen und Masse bleiben, wie sie sind.
- «falsch» ist ein kurzer Ausschnitt, Zeichen für Zeichen aus dem Absatz abgeschrieben (2 bis 8 Wörter). «richtig» ist genau dieser Ausschnitt, korrigiert.
- «grund» sagt in höchstens 5 Wörtern, was falsch war.
Antworte nur mit JSON: {"fehler":[{"nr":Nummer des Absatzes,"falsch":"…","richtig":"…","grund":"…"}]}. Ohne Fehler: {"fehler":[]}.

${A.map(x => x.n + ") " + x.t).join("\n")}`;
  const kopf = { headers: { "cache-control": "no-store" } }, lies = (x, k) => { const o = x && typeof x === "object" ? x : pickJson(x); return o && Array.isArray(o[k]) ? o[k] : null; };
  try {
    let F = null, last = null, wer = "", von = ""; const dran = [];   /* wer gesucht hat, prüft nicht; wer langsam war, kommt beim Prüfen zuletzt */
    const e1 = await ersteKi(FREE_MODELS, async m => { dran.push(m); const l = lies(await pwFrage(env, m, prompt), "fehler"); return l && korrekturenPruefen(l, A); }, 30000);
    if (e1.wert) { F = e1.wert; wer = e1.m; } else last = e1.fehler;
    if (F) textReserve(env, ctx, "korrektur", prompt);
    if (!F && last) { const t = await textReserve(env, ctx, "korrektur", prompt, last), l = t && t.text ? lies(t.text, "fehler") : null; if (l) { F = korrekturenPruefen(l, A); von = t.von; } }
    if (!F) { if (last) throw last; return Response.json({ fehler: [], geprueft: false, grund: "Die KI hat keine brauchbare Antwort gegeben." }, kopf); }
    if (!F.length) return Response.json({ fehler: [], geprueft: true }, kopf);
    /* die zweite KI sieht den ganzen Satz vorher und nachher */
    const satz = (x, neu) => { const t = A.find(y => y.n === x.n).t, p = t.indexOf(x.f), e = p + x.f.length, a = Math.max(0, p - 200, t.lastIndexOf(". ", p - 1) + 1, t.lastIndexOf("? ", p - 1) + 1, t.lastIndexOf("! ", p - 1) + 1), z = t.slice(e).search(/[.!?](\s|$)/); return (t.slice(a, p) + neu + t.slice(e, z < 0 ? e + 200 : e + Math.min(200, z + 1))).trim(); };
    const zwei = `Prüfe streng diese Korrekturen eines deutschen Textes (Schweizer Schreibweise mit «ss»). Lies jeden Satz vorher und nachher ganz durch.
Eine Korrektur ist nur gut, wenn vorher wirklich ein Fehler da war und der Satz nachher an dieser Stelle richtig ist, mit gleichem Sinn. Andere Fehler im gleichen Satz zählen nicht.
Antworte nur mit JSON: {"ok":[Nummern der guten Korrekturen]}.

${F.map((x, i) => `${i + 1}. Vorher: ${satz(x, x.f)}\n   Nachher: ${satz(x, x.r)}\n   Geändert: «${x.f}» in «${x.r}»`).join("\n")}`;
    let ok = (await ersteKi(FREE_MODELS.filter(m => !dran.includes(m)).concat(dran.filter(m => m !== wer)), async m => lies(await pwFrage(env, m, zwei, "low"), "ok"), 15000)).wert || null;
    if (!ok) { const st = gedaechtnis(env); if (st) try { const t = await st.text({ art: "korrektur", prompt: zwei, ohne: von, nebenbei: true }); if (t && t.text) ok = lies(t.text, "ok"); } catch (e) {} }
    if (ok) { const J = new Set(ok.map(Number)); F = F.filter((_, i) => J.has(i + 1)); }
    return Response.json({ fehler: F, geprueft: !!ok }, kopf);
  } catch (e) { return kiAntwortFehler(e); }
}
/* Titelbild: eine KI wählt aus der Liste der gezeichneten Motive die passendsten (nur Namen aus der Liste gelten) */
async function pwTitel(req, env) {
  let b = {}; try { b = await req.json(); } catch (e) {}
  const name = pwRein(b.name, 120), text = pwRein(b.text, 2500);
  const sz = (Array.isArray(b.szenen) ? b.szenen : []).slice(0, 60).map(x => ({ k: pwRein(x && x.k, 30), name: pwRein(x && x.name, 60), worte: pwRein(x && x.worte, 160) })).filter(x => /^[a-z0-9-]+$/.test(x.k));
  if (!name || !sz.length) return new Response("Ungültig", { status: 400 });
  const prompt = `Für eine Lerndokumentation eines Gärtner-Lernenden mit dem Titel «${name}» soll ein Titelbild gewählt werden.
Hier ist der Anfang des Texts: ${text || "(noch kein Text)"}
Welche 3 dieser gezeichneten Motive passen am besten (das beste zuerst)? Antworte nur mit JSON: {"szenen":["schluessel", …]}.
MOTIVE:
${sz.map(x => `${x.k}: ${x.name} (${x.worte})`).join("\n")}`;
  for (const m of FREE_MODELS) {
    try {
      const r = await pwFrage(env, m, prompt), o = r && typeof r === "object" ? r : pickJson(r);
      const l = o && Array.isArray(o.szenen) ? o.szenen.map(String).filter((k, i, a) => sz.some(x => x.k === k) && a.indexOf(k) === i).slice(0, 4) : [];
      if (l.length) return Response.json({ szenen: l }, { headers: { "cache-control": "no-store" } });
    } catch (e) { if (isLimit(e)) break; }
  }
  return Response.json({ szenen: [] }, { headers: { "cache-control": "no-store" } });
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
   Neue Fotos prüfen alle KIs im Team (Cloudflare-Jury = eine Stimme, dazu KI_LISTE); zwei müssen einig sein;
   sonst kommen sie in die Warteschlange für die Nachtschicht. ---- */
const URTEIL_V = 5;
/* Nachprüfung alter Urteile: nur mit den Gratis-KIs und nur, wenn kein neues Foto wartet. Höchstens so viele pro Tag (UTC); bis zur Nachtschicht
   nur die Hälfte, damit am Tag genug Kontingent für Neues bleibt. Bei ca. 12'000 Fotos kommt so jedes etwa einmal im Monat dran. */
const NACH_MAX = 400, NACH_TAG = 200, NACH_NEBEN = 100, NACH_ALT = 20 * 864e5;
const istTagesLimit = e => /4006|daily|neuron/i.test(String(e && e.message || e));
const istKurzLimit = e => /\b429\b|capacity|3040|rate.?limit|too many requests/i.test(String(e && e.message || e));
/* ---- Reserve-KIs: springen ein, wenn Cloudflare am Limit ist. Alle gratis (ohne Kreditkarte, dauerhaft).
   Fehlt ein Schlüssel, wird die KI übersprungen. Jede hat ihre eigene Pause und höchstens «gleich» Anfragen auf einmal.
   tag/monat = bekannte Gratis-Grenzen (für die Übersicht), tokFoto = Schätzung Tokens pro Foto, bis gemessen. ---- */
/* Lern-Erinnerung: nur die Push-Dienste der Browser (sonst könnte jemand den Server beliebige Adressen aufrufen lassen) */
const PUSH_HOSTS = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|(?:[a-z0-9-]+\.)*push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\/[\x21-\x7e]+$/;
const PUSH_SEITE = { josua: "https://josua-eicher.pflanzenwerk.workers.dev", nuria: "https://nuria-willi.pflanzenwerk.workers.dev" };
const b64url = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
/* Tag und Minute in der Schweiz (Sommer- und Winterzeit) */
const chZeit = ms => { const T = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Zurich", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(ms).map(p => [p.type, p.value])); return { tag: `${T.year}-${T.month}-${T.day}`, min: +T.hour * 60 + +T.minute }; };
/* wie viele dieser Pflanzen kennt die Seite (eigene Listen, Oeschberg-Liste, Katalog; ohne fremde Wünsche und alte Namen) */
const inListe = R => BEKANNT.size ? R.filter(x => BEKANNT.has(x.la)).length : R.length;
const KI_LISTE = [
  { id: "groq", name: "Groq", secret: "GROQ_API_KEY", schl: /gsk_[A-Za-z0-9]{20,}/, url: "https://api.groq.com/openai/v1/chat/completions", bild: "qwen/qwen3.8-27b", text: "openai/gpt-oss-120b",
    maxTok: "max_completion_tokens", extraBild: { reasoning_effort: "none", reasoning_format: "hidden" }, extraText: { reasoning_effort: "medium" }, gleich: 3,
    tag: { anfragen: 1000, tokens: 200000 }, tokFoto: 2300, reset: "utc", link: "https://console.groq.com/keys", limits: "200'000 Tokens pro Tag, 8000 Tokens pro Minute; die Zahl der Anfragen pro Tag meldet Groq in jeder Antwort" },
  { id: "zai", name: "Z.ai (GLM)", secret: "ZAI_API_KEY", url: "https://api.z.ai/api/paas/v4/chat/completions", bild: "glm-4.6v-flash", text: "glm-4.7-flash",
    bildRoh: true, extra: { thinking: { type: "disabled" } }, maxBild: 60, gleich: 1, tag: { anfragen: 1000, geschaetzt: true }, tokFoto: 1600, link: "https://z.ai/manage-apikey/apikey-list", limits: "Flash-Modelle gratis; Grenzen nicht veröffentlicht (ca. 1 Anfrage gleichzeitig, ca. 1000 pro Tag)" },
  { id: "cohere", name: "Cohere", secret: "COHERE_API_KEY", url: "https://api.cohere.com/v2/chat", art: "cohere", bild: "command-a-vision-07-2025", text: "command-a-vision-07-2025",
    gleich: 2, monat: { anfragen: 1000 }, tokFoto: 1600, link: "https://dashboard.cohere.com/api-keys", limits: "Trial-Schlüssel: 1000 Anfragen pro Monat, 20 pro Minute" },
  /* Moondream: eigenes Format (Frage + Bild), kann nur Fotos anschauen. Gratis-Plan: 5 $ Guthaben, jeden Monat neu */
  { id: "moondream", name: "Moondream", secret: "MOONDREAM_API_KEY", art: "moondream", nurBild: true, bildFrage: la => `Photo of the plant ${la}. What does the photo mainly show: a close-up of FLOWER(s), a close-up of LEAF or leaves, the whole PLANT (shrub, tree or whole growth habit), or OTHER (drawing, herbarium sheet, text, no real plant)? Answer with exactly one word: FLOWER, LEAF, PLANT or OTHER.`, url: "https://api.moondream.ai/v1/query", bild: "moondream (Standard-Modell)", text: "–",
    gleich: 2, monat: { anfragen: 15000, tokens: 16000000 }, tokFoto: 1000, link: "https://moondream.ai/", limits: "Gratis-Plan: 5 $ Guthaben pro Monat (erneuert sich jeden Monat). 0.30 $ pro 1 Mio. Tokens, ein Foto ca. 1000 Tokens: reicht für ca. 16 Mio. Tokens, ca. 15'000 Fotos pro Monat; 2 Anfragen pro Sekunde, ohne Kreditkarte" },
  /* CheapLLM: hatte bis am 14.12.2026 eine kleine Gratis-Stufe, seither nur noch Code 402. Bleibt hier nur, damit die Zahlen von früher einen Namen haben. */
  { id: "cheapllm", name: "CheapLLM", secret: "CHEAPLLM_API_KEY", url: "https://cheapllm.shop/v1/chat/completions", bild: "deepseek-v4.1-flash-1017", text: "deepseek-v4.1-flash-1017",
    maxBild: 200, gleich: 1, tag: { anfragen: 72, tokens: 144000 }, tokFoto: 1500, link: "https://cheapllm.shop/dashboard", eingestellt: "14. Dezember 2026", limits: "keine Gratis-Stufe mehr, antwortet nur noch mit Code 402 (zuerst bezahlen)" },
  /* Gemini Flash-Lite: bezahlt mit Prepaid-Guthaben, sehr günstig und zuverlässig. Sparsam eingesetzt:
     kommt erst nach den Gratis-KIs dran (bestätigt eine Stimme oder entscheidet allein, wenn sonst keine frei ist),
     macht nach jeder Anfrage abstand ms Pause (im Minutentakt für neue Fotos sind es bis BEZ_LAUF kurz hintereinander) und
     höchstens tagMax Anfragen pro Tag (ca. 0.10 $, 10 $ reichen ca. 3 Monate). Beim Nachprüfen alter Fotos macht sie nie mit. */
  { id: "gemini", name: "Gemini (bezahlt)", secret: "GEMINI_API_KEY", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", bild: "gemini-2.5-flash-lite", text: "gemini-2.5-flash-lite", ersatz: "gemini-flash-lite-latest",
    allein: true, bezahlt: { inUSD: 0.10, outUSD: 0.40, guthaben: 10 }, tagMax: 700, abstand: 15e3, gleich: 1, tokFoto: 1400, link: "https://aistudio.google.com/app/apikey",
    limits: "bezahlt mit Guthaben: ca. 0.10 $ pro 1 Mio. Eingabe-Tokens, ein Foto ca. 0.00014 $; höchstens 700 Anfragen pro Tag (ca. 0.10 $) und 3 pro Minute, 10 $ reichen für ca. 70'000 Fotos" }
];
/* Rate-Limit-Header (x-ratelimit-*, ratelimit*) einer Antwort, gekürzt */
function kiHeader(h) { const o = {}; if (h && h.forEach) h.forEach((v, k) => { if (/ratelimit/i.test(k) && Object.keys(o).length < 12) o[k.toLowerCase()] = String(v).slice(0, 40); }); return o; }
/* Dauer aus «2m59.56s», «1h2m», «30s», «120ms» oder Sekunden → Millisekunden */
function dauerMs(v) {
  v = String(v == null ? "" : v).trim(); if (!v) return 0;
  /* Zahl = Sekunden; sehr grosse Zahl = Zeitpunkt (Unix-Sekunden oder -Millisekunden), dann die Zeit bis dahin */
  if (/^\d+(\.\d+)?$/.test(v)) { const n = +v; if (n > 1e12) return Math.max(0, n - Date.now()); if (n > 1e9) return Math.max(0, n * 1000 - Date.now()); return n * 1000; }
  let ms = 0, ok = false; const re = /(\d+(?:\.\d+)?)(ms|h|m|s)/g; let m;
  while ((m = re.exec(v))) { ok = true; ms += +m[1] * { ms: 1, s: 1e3, m: 6e4, h: 36e5 }[m[2]]; }
  return ok ? ms : 0;
}
/* Schlüssel bereinigen: beim Einfügen rutschen oft Leerzeichen, Zeilenumbrüche, Anführungszeichen oder Text mit.
   Kennt die KI die Form ihres Schlüssels (z. B. gsk_… bei Groq), wird genau dieser Teil genommen. */
function schluessel(v, form) {
  const t = String(v || "").replace(/[\u200b-\u200d\ufeff]/g, ""), m = form && t.match(form);
  if (m) return m[0];
  return t.replace(/\s+/g, "").replace(/^["']+|["']+$/g, "").replace(/^Bearer/i, "").replace(/^[A-Z_]+=/, "");
}
/* Secret lesen. Manche KIs finden ihren Schlüssel auch unter einem ähnlichen Namen (z. B. Tippfehler «SILLICONFLOW_KEY») */
function geheimName(env, ki) { if (!ki || !ki.secret || !env) return null; if (env[ki.secret]) return ki.secret; if (!ki.secretRe) return null; return Object.keys(env).find(n => ki.secretRe.test(n) && typeof env[n] === "string" && env[n].trim()) || null; }
const geheim = (env, ki) => { const n = geheimName(env, ki); return n ? env[n] : ""; };
const kiFehler = (m, pauseMs, grund) => Object.assign(new Error(m), { pauseMs, grund });
/* Eine Reserve-KI fragen. bild = data-URL oder null (nur Text). Gibt { text, tok, hdr } zurück, wirft bei Fehler (mit pauseMs). */
async function kiFrage(env, ki, frage, bild, maxTok) {
  const content = bild ? [{ type: "text", text: frage }, { type: "image_url", image_url: ki.bildStr ? bild : { url: ki.bildRoh ? bild.slice(bild.indexOf(",") + 1) : bild } }] : frage;
  const extra = { ...(ki.extra || {}), ...((bild ? ki.extraBild : ki.extraText) || {}) };
  const body = ki.art === "moondream" ? { image_url: bild, question: frage, stream: false } : { model: bild ? ki.bild : ki.text, messages: [{ role: "user", content }], temperature: 0, [ki.maxTok || "max_tokens"]: maxTok, ...extra };
  const headers = { "content-type": "application/json", "user-agent": "Pflanzenkenntnisse-Lernseite/1.0 (Gaertner-Ausbildung)" };
  if (ki.secret) { const k = schluessel(geheim(env, ki), ki.schl); if (ki.art === "moondream") headers["x-moondream-auth"] = k; else headers.authorization = "Bearer " + k; }
  const send = b => fetch(ki.url, { method: "POST", headers, body: JSON.stringify(b) });
  let r;
  try {
    r = await send(body);
    /* Modell umbenannt (z. B. neue Gemini-Version): einmal mit dem Ersatz-Namen versuchen */
    if (r.status === 404 && ki.ersatz && body.model !== ki.ersatz) { body.model = ki.ersatz; r = await send(body); }
    if (r.status === 400 && Object.keys(extra).length) {
      const t = await r.text();
      if (!/reason|think|template|kwargs|unknown|unrecogn|extra|not (permitted|supported)|invalid/i.test(t)) throw kiFehler(ki.name + " 400 " + t.slice(0, 100), 60e3, "Fehler 400 (Foto abgelehnt)");
      const b2 = { ...body }; for (const k of Object.keys(extra)) delete b2[k]; r = await send(b2);
    }
  } catch (e) {
    if (e && e.pauseMs != null) throw e;
    /* den echten Grund mitschreiben (z. B. «Too many subrequests» oder Zeitüberschreitung), sonst weiss niemand, was los ist */
    const m = String(e && e.message || e).replace(/\s+/g, " ").slice(0, 80);
    throw kiFehler(ki.name + " nicht erreichbar: " + m, /subrequest/i.test(m) ? 1 : 5 * 60e3, "nicht erreichbar (" + m + ")");
  }
  const hdr = kiHeader(r.headers);
  if (r.status === 429) {
    const t = await r.text().catch(() => "");
    let ms = Math.max(60e3, dauerMs(r.headers.get("retry-after")), dauerMs(r.headers.get("x-ratelimit-reset-requests")) && r.headers.get("x-ratelimit-remaining-requests") === "0" ? dauerMs(r.headers.get("x-ratelimit-reset-requests")) : 0);
    let grund = "Limit pro Minute"; ms = Math.min(ms, 10 * 60e3);
    if (/per day|daily|\bTPD\b|\bRPD\b|quota|insufficient|balance|1113/i.test(t)) { ms = Math.max(ms, 36e5); grund = "Tageslimit"; }
    if (/\/ ?month|per month|monthly/i.test(t)) { const d = new Date(Date.now()); ms = Math.max(ms, Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - Date.now()); grund = "Monatslimit"; }
    /* OVH ohne Konto: «1 Anfrage pro Jahr» (x-ratelimit-remaining-year: 0, ratelimit-reset in Sekunden, z. B. 29 Tage). Nicht alle 10 Minuten neu versuchen */
    const jahr = r.headers.get("x-ratelimit-remaining-year"), rs = +(r.headers.get("ratelimit-reset") || 0);
    if (jahr === "0" || rs > 864e2) { ms = Math.max(ms, Math.min(rs > 0 ? rs * 1e3 : 30 * 864e5, 31 * 864e5)); grund = jahr === "0" ? "Jahreslimit" : "Langes Limit"; }
    throw Object.assign(kiFehler(ki.name + " 429", Math.min(ms, 31 * 864e5), grund), { hdr });
  }
  if (r.status === 402) { let t = ""; try { t = (await r.text()).replace(/\s+/g, " ").slice(0, 70); } catch (e) {} throw kiFehler(ki.name + " 402 " + t, 36e5, "Gratis-Plan nicht aktiv (402)"); }
  if (r.status === 405) { let t = ""; try { t = (await r.text()).slice(0, 80); } catch (e) {} throw kiFehler(ki.name + " 405 " + t, 36e5, "Fehler 405 (Anbieter lehnt die Anfrage ab)"); }
  if (r.status === 401 || r.status === 403) throw kiFehler(ki.name + " " + r.status, 36e5, ki.secret ? "Schlüssel ungültig" : "gesperrt");
  if (r.status === 404 || r.status === 410) throw kiFehler(ki.name + " " + r.status, 216e5, "Modell nicht gefunden");
  if (r.status >= 500) { let t = ""; try { t = (await r.text()).replace(/\s+/g, " ").slice(0, 80); } catch (e) {} throw kiFehler(ki.name + " " + r.status + " " + t, 5 * 60e3, "Störung beim Anbieter (" + r.status + ")"); }
  if (!r.ok) { let t = ""; try { t = (await r.text()).slice(0, 100); } catch (e) {} /* 413/415/422: dieses eine Foto passt der KI nicht → nur 1 Minute Pause, nicht 10 */
    throw kiFehler(ki.name + " " + r.status + " " + t, [413, 415, 422].includes(r.status) ? 60e3 : 0, "Fehler " + r.status); }
  const j = await r.json().catch(() => null);
  let text = "", tok = 0;
  if (ki.art === "moondream") text = String(j && j.answer || "");
  else if (ki.art === "cohere") {
    text = ((j && j.message && j.message.content) || []).map(c => c && c.text || "").join("");
    const u = j && j.usage && (j.usage.tokens || j.usage.billed_units) || {}; tok = (+u.input_tokens || 0) + (+u.output_tokens || 0);
  } else {
    const c = j && j.choices && j.choices[0] && j.choices[0].message; text = String(c && c.content || "");
    const u = j && j.usage || {}; tok = +u.total_tokens || (+u.prompt_tokens || 0) + (+u.completion_tokens || 0);
  }
  return { text: text.replace(/<think>[\s\S]*?(<\/think>|$)/gi, " ").trim(), tok: Math.max(0, Math.round(tok)) || 0, hdr };
}
/* Cloudflare-Neuronen: Workers AI meldet sie nicht. Darum zählt jeder Aufruf «Einheiten» (Clef/Scout 1, Qwen 1,5, Angaben 6, Prüfen 8),
   Neuronen = Einheiten × Faktor. Faktor zuerst geschätzt (35), gemessen sobald das Tageslimit erreicht wird (10'000 / Einheiten des Tages). */
/* bezahlte KI im Minutentakt: so viele Fotos pro Durchgang, mit so viel Abstand (ms) */
const BEZ_LAUF = 3, BEZ_ABSTAND = 4e3;
const CF_NEURONEN = 10000, CF_FAKTOR = 35, CF_E = { angaben: 6, pruefen: 8 }, FOTOS_PRO_PFLANZE = 12, ANGABEN_E = 6;
const RESERVE_NAMEN = KI_LISTE.filter(k => !k.eingestellt).map(k => k.name.replace(/ \(.*\)/, "")).join(" → ");
/* mehr Fotos pro Tag schafft die Seite nicht (Nachtschicht ca. 4 pro Minute × 3 Std. + Klicks beim Lernen) */
const FOTOS_TAG_MAX = 1000;
/* Cron der Tagesprüfung (wrangler.jsonc): jede Minute, 05 bis 21 Uhr Schweizer Zeit */
const TAG_PRUEFEN = "* 4-20 * * *";
const TEST_MAX = 20, TEST_ABSTAND = 15e3, RESERVE_TEXT_MAX = 100;
const TEST_TEXT = "Wie heisst die Pflanze «Acer campestre» auf Deutsch? Antworte nur mit dem deutschen Namen.";
/* Zahlen der KI-Übersicht: für jede KI Status, heute genutzt, übrig und «reicht noch für ca. X Fotos».
   Grundlage: gemessene Durchschnitte (Einheiten bzw. Tokens pro Foto), sonst die Schätzung in KI_LISTE. Gesamt = Summe der KIs, die heute noch können. */
const nf0 = n => Math.max(0, Math.floor(+n || 0)).toLocaleString("de-CH");
function kiRechnung(s, jetzt) {
  s = s || {};
  const z = x => Number.isFinite(+x) ? Math.max(0, +x) : 0, H = s.heute || {}, cf = s.cf || {}, out = [];
  const tag0 = jetzt - jetzt % 864e5, tagEnde = tag0 + 864e5, d = new Date(jetzt), monatEnde = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1);
  const kal = z(cf.kal) || CF_FAKTOR, gemessen = z(cf.kalN) > 0, eFoto = z(cf.fotoN) >= 5 && z(cf.fotoE) > 0 ? z(cf.fotoE) / z(cf.fotoN) : 1.15;
  const verbraucht = s.cfLeer ? CF_NEURONEN : Math.min(CF_NEURONEN, Math.round(z(cf.einheiten) * kal)), uebrig = CF_NEURONEN - verbraucht;
  out.push({ id: "cf", name: "Cloudflare Workers AI", rolle: "im Team (Jury aus 3 Modellen)", status: s.cfLeer ? "Tageslimit erreicht" : z(s.cfPause) > jetzt ? "kurze Pause" : "bereit",
    stufe: s.cfLeer ? "aus" : z(s.cfPause) > jetzt ? "pause" : "an", pause: s.cfLeer ? tagEnde : z(s.cfPause) > jetzt ? z(s.cfPause) : 0,
    heute: z(H.cf), texte: z(H.angabenCf) + z(H.pruefenCf), wahl: z(H.wahl), verbraucht, uebrig, limit: CF_NEURONEN, einheit: "Neuronen",
    proFoto: Math.round(eFoto * kal), fotos: Math.floor(uebrig / (eFoto * kal)), angaben: Math.floor(uebrig / (ANGABEN_E * kal)), geschaetzt: !gemessen, reset: tagEnde,
    basis: gemessen ? "Neuronen pro Foto gemessen" : "Neuronen pro Foto geschätzt" });
  for (const k of s.kis || []) {
    const ki = KI_LISTE.find(x => x.id === k.id) || {}, avg = z(k.n) >= 3 && z(k.tok) > 0 ? z(k.tok) / z(k.n) : (ki.tokFoto || 2000);
    const h = k.hdr || {}, frisch = z(k.ht) >= tag0, rest = re => { for (const [n, v] of Object.entries(h)) if (/remaining/.test(n) && re.test(n)) { const x = parseFloat(v); if (Number.isFinite(x)) return Math.max(0, x); } return null; };
    const genutzt = z(k.heute) + z(k.texte), pause = z(k.pause) > jetzt ? z(k.pause) : 0;
    const r = { id: k.id, name: k.name, rolle: ki.allein ? "bezahlt, kommt zuletzt" : "im Team", heute: z(k.heute), texte: z(k.texte), tokHeute: z(k.tokHeute), monat: z(k.monat), proFoto: Math.round(avg), einheit: "Tokens",
      geschaetzt: !(z(k.n) >= 3), fotos: null, uebrig: null, limit: null, reset: null, basis: "", grund: k.grund || "", pause };
    if (k.eingestellt) Object.assign(r, { status: "eingestellt seit " + k.eingestellt, stufe: "weg", fotos: 0 });
    else if (k.schluessel === false) Object.assign(r, { status: "kein Schlüssel eingetragen", stufe: "leer", fotos: 0 });
    else {
      Object.assign(r, pause ? { status: (/limit/i.test(k.grund) ? k.grund : k.grund ? "Pause: " + k.grund : "Pause"), stufe: "pause" } : { status: "bereit", stufe: "an" });
      /* Gratis-Plan aus (402) oder Schlüssel abgelehnt: bleibt so, bis eine Anfrage wieder klappt (nicht «bereit», nur weil die Pause vorbei ist) */
      const hart = /402|Schlüssel ungültig/.test(k.grund || "");
      if (hart) Object.assign(r, { status: k.grund, stufe: "aus" });
      if (ki.bezahlt) {
        /* bezahlt: Guthaben minus geschätzte Kosten; pro Tag höchstens tagMax */
        const G = z(k.guthaben) || ki.bezahlt.guthaben, usd = z(k.usd), rest = Math.max(0, G - usd), pf = (avg * ki.bezahlt.inUSD + 2 * ki.bezahlt.outUSD) / 1e6, vorrat = Math.floor(rest / pf);
        Object.assign(r, { fotos: Math.max(0, Math.min(vorrat, (ki.tagMax || FOTOS_TAG_MAX) - genutzt)), vorrat, usd, uebrig: rest, limit: G, einheit: "$ Guthaben", allein: true, geschaetzt: true,
          basis: `ca. ${(pf * 1000).toFixed(3)} $ pro 1000 Fotos; höchstens ${nf0(ki.tagMax || FOTOS_TAG_MAX)} pro Tag` });
      } else if (ki.tag && ki.tag.tokens) {
        const gemeldet = parseFloat(h["x-ratelimit-limit-requests"]), anf = gemeldet > 0 ? gemeldet : ki.tag.anfragen;
        let req = frisch ? rest(/request/) : null; if (req == null) req = anf - genutzt;
        const tok = ki.tag.tokens - z(k.tokHeute);
        Object.assign(r, { fotos: Math.max(0, Math.min(req, Math.floor(tok / avg))), uebrig: Math.max(0, tok), limit: ki.tag.tokens, reset: frisch && h["x-ratelimit-reset-requests"] ? z(k.ht) + dauerMs(h["x-ratelimit-reset-requests"]) : tagEnde, basis: `höchstens ${nf0(anf)} Anfragen und ${nf0(ki.tag.tokens)} Tokens pro Tag${gemeldet > 0 ? " (von " + ki.name + " gemeldet)" : ""}` });
      } else if (ki.monat && ki.monat.tokens) {
        /* Monats-Tokens: Rest aus dem Header, sonst Monatsgrenze minus (Anfragen diesen Monat × Tokens pro Foto) */
        const hm = frisch ? rest(/month|monat/) : null, m = hm != null ? hm : Math.max(0, ki.monat.tokens - z(k.monat) * avg);
        /* «heute» = Monatsrest gleichmässig auf die restlichen Tage verteilt, damit die Gesamtzahl nicht explodiert */
        const tageRest = Math.max(1, Math.ceil((monatEnde - jetzt) / 864e5)), viel = Math.floor(m / avg / tageRest) > FOTOS_TAG_MAX;
        Object.assign(r, { fotos: Math.min(FOTOS_TAG_MAX, Math.floor(m / avg / tageRest)), mehr: viel, uebrig: m, limit: ki.monat.tokens, einheit: "Tokens diesen Monat", reset: monatEnde, geschaetzt: hm == null || r.geschaetzt,
          basis: (hm != null ? "aus den Antwort-Headern (Monat)" : `Gratis-Plan: ca. ${Math.round(ki.monat.tokens / 1e6)} Mio. Tokens pro Monat`) + (viel ? `; mehr als ${FOTOS_TAG_MAX.toLocaleString("de-CH")} Fotos schafft die Seite pro Tag sowieso nicht` : "") });
      } else if (ki.monat) {
        const u = Math.max(0, ki.monat.anfragen - z(k.monat));
        Object.assign(r, { fotos: u, uebrig: u, limit: ki.monat.anfragen, einheit: "Anfragen diesen Monat", reset: monatEnde, basis: "1 Anfrage = 1 Foto, Monatsgrenze" });
      } else if (ki.proMinute) {
        Object.assign(r, { fotos: Math.min(ki.proMinute * Math.ceil((tagEnde - jetzt) / 6e4), 480), einheit: "Anfragen pro Minute", limit: ki.proMinute, geschaetzt: true, basis: ki.proMinute + " pro Minute, höchstens 4 Stunden Nachtschicht" });
      } else if (ki.tag) {
        const u = Math.max(0, ki.tag.anfragen - genutzt);
        Object.assign(r, { fotos: u, uebrig: u, limit: ki.tag.anfragen, einheit: "Anfragen", reset: tagEnde, geschaetzt: true, basis: "Tagesgrenze geschätzt (nicht veröffentlicht)" });
      } else {
        const m = rest(/month|monat/), dt = rest(/day|tag/);
        if (dt != null) Object.assign(r, { fotos: Math.floor(dt / avg), uebrig: dt, basis: "aus den Antwort-Headern (Tag)" });
        else if (m != null) Object.assign(r, { fotos: Math.floor(m / avg), uebrig: m, einheit: "Tokens diesen Monat", reset: monatEnde, basis: "aus den Antwort-Headern (Monat)" });
        else r.basis = "Grenze nur im eigenen Konto sichtbar";
      }
      if ((pause && /Tages|Monats|Jahres|Langes/.test(k.grund)) || hart) r.fotos = 0;
      /* Meldet der Anbieter selber «Monatslimit», gilt das, auch wenn die eigene Zählung noch Rest hätte */
      if (pause && ki.monat && /Monats/.test(k.grund) && z(r.uebrig) > 0) Object.assign(r, { uebrig: 0, gemeldet: true, basis: `${ki.name} hat das Limit selber gemeldet, nach ${nf0(z(k.monat))} Anfragen in diesem Monat` });
      /* Angaben ausfüllen: 1 Anfrage pro Mal; bei Groq zählen auch die Tokens (ca. 4000 pro Mal) */
      if (r.fotos != null) r.angaben = ki.tag && ki.tag.tokens ? Math.min(r.fotos, Math.floor(Math.max(0, ki.tag.tokens - z(k.tokHeute)) / 4000)) : r.fotos;
    }
    out.push(r);
  }
  const fertig = z(s.pflanzen && s.pflanzen.fertig), alle = z(s.fotos) + z(s.unklar), proPflanze = fertig >= 5 && alle >= fertig ? alle / fertig : FOTOS_PRO_PFLANZE;
  /* Ein Foto braucht zwei Stimmen: A = Stimmen der Gratis-KIs (auch Cloudflare), G = Stimmen der bezahlten KI.
     Sind die Gratis-KIs aufgebraucht, entscheidet die bezahlte allein. Fotos = max(G, (A + G) / 2).
     Ohne andere KI entscheidet Cloudflare allein (zählt ganz). */
  const cfF = Math.max(0, out[0].fotos || 0), freiF = out.slice(1).reduce((a, r) => a + (r.fotos > 0 && !r.allein ? r.fotos : 0), 0);
  const gemF = out.slice(1).reduce((a, r) => a + (r.fotos > 0 && r.allein ? r.fotos : 0), 0);
  const fotos = freiF > 0 || gemF > 0 ? Math.max(gemF, Math.floor((cfF + freiF + gemF) / 2)) : cfF;
  out.push({ id: "gesamt", fotos, pflanzen: Math.floor(fotos / proPflanze), proPflanze: Math.round(proPflanze * 10) / 10, angaben: out.reduce((a, r) => a + (r.angaben > 0 ? r.angaben : 0), 0), angabenCf: out[0].angaben,
    unbekannt: out.filter(r => r.fotos == null).map(r => r.name), geschaetzt: true });
  return out;
}
/* Cloudflare als Teammitglied in der Reihe der KIs (bis 4 Fotos gleichzeitig) */
const CF_TEAM = { id: "cf", name: "Cloudflare", gleich: 4 };
/* ---- Konto-Speicher: Listen, Lernstand, Aussehen, eigene Fotos und Lerndokus der angemeldeten Person. Ein Durable Object pro Konto («ko-<uid>», in Josuas
   Worker; Nurias Seite benutzt dieselbe Klasse), die uid kommt nur aus dem geprüften Firebase-Schlüssel. Vorher lag das in Firestore: Google liess den
   Dienst für das Projekt nicht mehr zu, und alle Änderungen blieben auf dem Gerät. Die Anmeldung selber (E-Mail, Passwort) macht weiterhin Firebase.
   Der Inhalt kommt gepackt vom Browser und wird hier nie geöffnet. Jede Änderung bekommt eine neue Fassung v; schreiben mit x-wenn geht nur, wenn sie
   noch stimmt, so überschreiben sich zwei Geräte nicht. «verzeichnis» zählt die Konten (nur Prüfsummen), damit niemand den Gratis-Speicher (5 GB) füllt. ---- */
const KO_TEIL = 1.5e6, KO_DOK = 12e6, KO_KONTO = 15e7, KO_BESITZER = 9e8, KO_DOKS = 2500, KO_TAG = 6000, KO_KONTEN = 25;
const KO_PFAD = /^(?:daten|fotos|pwdocs)\/[A-Za-z0-9_~-]{1,120}(?:\/teile\/\d{1,2})?$/;
export class Konto extends DurableObject {
  async hol(k) {
    const m = await this.ctx.storage.get("d:" + k); if (!m) return { v: 0, leer: !(await this.ctx.storage.get("summe")) };
    const K = Array.from({ length: m.n }, (_, i) => "t:" + k + ":" + i), T = await this.ctx.storage.get(K), b = new Uint8Array(m.b); let p = 0;
    for (const x of K) { const t = T.get(x); if (!t) return { v: 0 }; b.set(t, p); p += t.byteLength; }
    return { v: m.v, z: m.z, b };
  }
  /* wenn = erwartete Fassung (0 = gibt es noch nicht, null = egal), max = so viele Bytes darf das Konto belegen, darf = im Verzeichnis eingetragen */
  async setz(k, buf, z, wenn, max, darf) {
    const da = await this.ctx.storage.get("summe"); if (!da && !darf) return { neu: true };
    const S = da || { b: 0, n: 0, f: 0, tag: "", w: 0 }, alt = await this.ctx.storage.get("d:" + k), b = new Uint8Array(buf), tag = new Date().toISOString().slice(0, 10);
    if (wenn != null && wenn !== (alt ? alt.v : 0)) return { code: "aborted" };
    if (S.tag !== tag) { S.tag = tag; S.w = 0; } if (S.w >= KO_TAG) return { code: "tag" };
    const mehr = b.byteLength - (alt ? alt.b : 0); if ((mehr > 0 && S.b + mehr > max) || (!alt && S.n >= KO_DOKS)) return { code: "voll" };
    const n = Math.ceil(b.byteLength / KO_TEIL), o = {}; for (let i = 0; i < n; i++) o["t:" + k + ":" + i] = b.slice(i * KO_TEIL, (i + 1) * KO_TEIL);
    S.b += mehr; S.f++; S.w++; if (!alt) S.n++; o["d:" + k] = { v: S.f, n, b: b.byteLength, z: z ? 1 : 0, t: Date.now() }; o.summe = S;
    await this.ctx.storage.put(o);
    if (alt && alt.n > n) await this.ctx.storage.delete(Array.from({ length: alt.n - n }, (_, i) => "t:" + k + ":" + (n + i)));
    return { v: S.f };
  }
  async weg(k) {
    const alt = await this.ctx.storage.get("d:" + k), S = await this.ctx.storage.get("summe"); if (!alt || !S) return;
    S.b -= alt.b; S.n--; await this.ctx.storage.put("summe", S);
    await this.ctx.storage.delete(["d:" + k, ...Array.from({ length: alt.n }, (_, i) => "t:" + k + ":" + i)]);
  }
  async allesWeg() { await this.ctx.storage.deleteAll(); }
  /* nur in «verzeichnis»: neues Konto eintragen, falls noch Platz ist */
  async dabei(h) { const L = (await this.ctx.storage.get("leute")) || {}; if (L[h]) return true; if (Object.keys(L).length >= KO_KONTEN) return false; L[h] = Date.now(); await this.ctx.storage.put("leute", L); return true; }
  async austragen(h) { const L = (await this.ctx.storage.get("leute")) || {}; if (L[h]) { delete L[h]; await this.ctx.storage.put("leute", L); } }
}
async function kontoApi(req, env) {
  const kopf = { "cache-control": "no-store" }, nein = (status, code, mehr) => Response.json({ code, ...mehr }, { status, headers: kopf });
  if (!env.KONTO) return nein(503, "unavailable");
  const m = /^Bearer (\S+)$/.exec(req.headers.get("authorization") || ""); if (!m) return nein(401, "unauthenticated");
  try { await pwSchluessel(); } catch (e) { return nein(503, "unavailable"); }
  let uid = null; try { uid = await pwTokenPruefen(m[1]); } catch (e) {}
  if (!uid || !/^[A-Za-z0-9]{1,128}$/.test(uid)) return nein(401, "unauthenticated");
  const q = new URL(req.url).searchParams, k = q.get("k") || "", st = env.KONTO.get(env.KONTO.idFromName("ko-" + uid)), alles = k === "*" && req.method === "DELETE";
  if (!alles && !KO_PFAD.test(k)) return nein(400, "invalid-argument");
  const verz = () => env.KONTO.get(env.KONTO.idFromName("verzeichnis")), summe = async () => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("konto|" + uid)))].slice(0, 10).map(b => b.toString(16).padStart(2, "0")).join("");
  if (req.method === "GET") {
    const r = await st.hol(k); if (!r.b) return nein(404, "not-found", { leer: !!r.leer });
    const auf = !!r.z && q.has("auf");   /* Browser, die nicht selber auspacken können */
    return new Response(auf ? new Response(r.b).body.pipeThrough(new DecompressionStream("gzip")) : r.b, { headers: { ...kopf, "content-type": "application/octet-stream", "x-v": String(r.v), "x-z": r.z && !auf ? "1" : "0" } });
  }
  if (req.method === "PUT") {
    if (+(req.headers.get("content-length") || 0) > KO_DOK) return nein(413, "invalid-argument");
    const b = await req.arrayBuffer(); if (!b.byteLength) return nein(400, "invalid-argument"); if (b.byteLength > KO_DOK) return nein(413, "invalid-argument");
    const w = req.headers.get("x-wenn"), wenn = /^\d{1,15}$/.test(w || "") ? +w : null, max = PW_BESITZER.includes(uid) ? KO_BESITZER : KO_KONTO, z = req.headers.get("x-z") === "1";
    let r = await st.setz(k, b, z, wenn, max, false);
    if (r.neu) { if (!(await verz().dabei(await summe())) && !PW_BESITZER.includes(uid)) return nein(507, "resource-exhausted"); r = await st.setz(k, b, z, wenn, max, true); }
    if (r.code) return nein({ aborted: 409, tag: 429, voll: 507 }[r.code], r.code === "aborted" ? "aborted" : "resource-exhausted");
    return Response.json({ v: r.v }, { headers: kopf });
  }
  if (req.method === "DELETE") { if (alles) { await st.allesWeg(); await verz().austragen(await summe()); } else await st.weg(k); return Response.json({ ok: true }, { headers: kopf }); }
  return nein(405, "invalid-argument");
}
/* ---- Freigabe-Code: wer angemeldet ist, erstellt einen 6-stelligen Code (1 Tag bis 1 Monat gültig, wählbar). Wer ihn eingibt,
   sieht diesen Stand, nur lesen. Die Seite schickt den Stand (die abgeglichenen «pk:»-Einträge), eigene Fotos und eigene Lerndokus
   hierher; der Besucher bekommt nur diese Kopie. Gespeichert im Durable Object «Freigabe»: eine Instanz pro Konto (Josuas Konto auf
   seiner Seite: «freigabe»), dazu die Instanz «fg-index»: welcher Code zu welchem Konto gehört, Bremse für falsche Codes und der
   Schlüssel für das Besucher-Cookie. Läuft der Code ab oder wird er gelöscht, wird alles gelöscht.
   Falsche Codes werden gebremst (pro Gerät 8 in 15 Minuten, alle zusammen 60 pro Stunde). ---- */
const FG_DAUER = [1, 3, 7, 14, 30], FG_MAX_KONTEN = 10;
const VERLAUF_TAGE = 730;   /* so viele Tage bleiben im Verlauf der KI-Übersicht (Fotos und Seitenaufrufe) */
const FG_TAGE = 3, FG_STAND_MAX = 8e6, FG_TEIL = 900000, FG_FOTO_MAX = 800000, FG_DOKU_MAX = 12e6;
const FG_WEG = "pkans=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Strict";
const fgNo = { "cache-control": "no-store" };
const fgDO = (env, name) => env.FREIGABE && /^(freigabe|fg-[A-Za-z0-9]{1,128})$/.test(String(name || "")) ? env.FREIGABE.get(env.FREIGABE.idFromName(name)) : null;
const fgIdx = env => env.FREIGABE ? env.FREIGABE.get(env.FREIGABE.idFromName("fg-index")) : null;
const fgTage = x => FG_DAUER.includes(+x) ? +x : FG_TAGE;
const fgTeile = s => { const a = []; for (let i = 0; i < s.length; i += FG_TEIL) a.push(s.slice(i, i + FG_TEIL)); return a.length ? a : [""]; };
const fgId = x => /^[A-Za-z0-9_-]{1,64}$/.test(String(x || "")) ? String(x) : "";
export class Freigabe extends DurableObject {
  async fgCode() { const c = await this.ctx.storage.get("code"); if (c && c.bis > Date.now()) return c; if (c) await this.allesWeg(); return null; }
  async allesWeg() { await this.ctx.storage.deleteAll(); try { await this.ctx.storage.deleteAlarm(); } catch (e) {} }
  async alarm() { const c = await this.ctx.storage.get("code"); if (!c || c.bis <= Date.now()) await this.allesWeg(); else await this.ctx.storage.setAlarm(c.bis); }
  async neu(tage) {
    const alt = await this.ctx.storage.get("code"), gen = ((alt && alt.gen) || 0) + 1;
    const fehl = await this.ctx.storage.get("fehlAlle");
    await this.allesWeg();
    const z = new Uint32Array(1); let code = "";
    do { crypto.getRandomValues(z); code = String(z[0] % 1e6).padStart(6, "0"); } while (/^(\d)\1{5}$/.test(code) || code === "123456");
    const c = { code, bis: Date.now() + fgTage(tage) * 864e5, gen, t0: Date.now() };
    await this.ctx.storage.put("code", c); if (fehl) await this.ctx.storage.put("fehlAlle", fehl);
    await this.ctx.storage.setAlarm(c.bis);
    return { code, bis: c.bis };
  }
  async info() { const c = await this.fgCode(); if (!c) return null; const m = await this.ctx.storage.get("stand:meta"); return { code: c.code, bis: c.bis, t: m ? m.t : 0, t0: c.t0 || 0 }; }
  /* Gültigkeit ändern: gilt ab jetzt so viele Tage */
  async dauer(tage) { const c = await this.fgCode(); if (!c) return null; c.bis = Date.now() + fgTage(tage) * 864e5; await this.ctx.storage.put("code", c); await this.ctx.storage.setAlarm(c.bis); return { code: c.code, bis: c.bis }; }
  /* nur in «fg-index»: Code → Konto-Instanz */
  async idxSetzen(code, name, bis, neu) {
    const a = (await this.ctx.storage.get("idx")) || {}, jetzt = Date.now();
    for (const [k, v] of Object.entries(a)) if (!v || v.bis <= jetzt || (v.name === name && k !== code)) delete a[k];
    if (a[code] && a[code].name !== name) return { ok: false, belegt: true };
    if (neu && !Object.values(a).some(v => v.name === name) && new Set(Object.values(a).map(v => v.name)).size >= FG_MAX_KONTEN) return { ok: false, voll: true };
    a[code] = { name, bis }; await this.ctx.storage.put("idx", a); return { ok: true };
  }
  async idxWeg(name) { const a = (await this.ctx.storage.get("idx")) || {}; for (const [k, v] of Object.entries(a)) if (v && v.name === name) delete a[k]; await this.ctx.storage.put("idx", a); return true; }
  async idxFinde(code, wer) {
    const jetzt = Date.now(), fk = "fehl:" + wer;
    const f = (await this.ctx.storage.get(fk)) || { n: 0, t: jetzt }, fa = (await this.ctx.storage.get("fehlAlle")) || { n: 0, t: jetzt };
    if (jetzt - f.t > 15 * 6e4) { f.n = 0; f.t = jetzt; } if (jetzt - fa.t > 36e5) { fa.n = 0; fa.t = jetzt; }
    if (f.n >= 8 || fa.n >= 60) return { ok: false, gesperrt: true };
    const a = (await this.ctx.storage.get("idx")) || {}, v = typeof code === "string" && code.length === 6 && Object.prototype.hasOwnProperty.call(a, code) ? a[code] : null;
    if (!v || v.bis <= jetzt) { f.n++; fa.n++; await this.ctx.storage.put({ [fk]: f, fehlAlle: fa }); return { ok: false, rest: Math.max(0, 8 - f.n) }; }
    await this.ctx.storage.delete(fk); return { ok: true, name: v.name };
  }
  async idxGeheim() {
    let g = await this.ctx.storage.get("geheim");
    if (!g) { const z = new Uint8Array(32); crypto.getRandomValues(z); g = [...z].map(b => b.toString(16).padStart(2, "0")).join(""); await this.ctx.storage.put("geheim", g); }
    return g;
  }
  async weg() { await this.allesWeg(); return true; }
  async standSetzen(text, t) {
    if (!(await this.fgCode())) return false;
    const alt = await this.ctx.storage.get("stand:meta"), teile = fgTeile(text), o = {};
    teile.forEach((x, i) => { o["stand:" + i] = x; });
    o["stand:meta"] = { t: +t || Date.now(), n: teile.length };
    await this.ctx.storage.put(o);
    if (alt && alt.n > teile.length) for (let i = teile.length; i < alt.n; i++) await this.ctx.storage.delete("stand:" + i);
    return true;
  }
  async standHol() { const m = await this.ctx.storage.get("stand:meta"); if (!m) return null; const k = []; for (let i = 0; i < m.n; i++) k.push("stand:" + i);
    const v = await this.ctx.storage.get(k); return { t: m.t, text: k.map(x => v.get(x) || "").join("") }; }
  async fotoSetzen(id, d) { if (!(await this.fgCode())) return false; await this.ctx.storage.put("foto:" + id, d); return true; }
  async fotoIds() { const m = await this.ctx.storage.list({ prefix: "foto:" }); return [...m.keys()].map(k => k.slice(5)); }
  async fotoHol(id) { return (await this.ctx.storage.get("foto:" + id)) || null; }
  async dokuSetzen(id, html) {
    if (!(await this.fgCode())) return false;
    const alt = await this.ctx.storage.get("doku:" + id), teile = fgTeile(html), o = {};
    teile.forEach((x, i) => { o["dokut:" + id + ":" + i] = x; }); o["doku:" + id] = { n: teile.length, t: Date.now() };
    await this.ctx.storage.put(o);
    if (alt && alt.n > teile.length) for (let i = teile.length; i < alt.n; i++) await this.ctx.storage.delete("dokut:" + id + ":" + i);
    return true;
  }
  async dokuIds() { const m = await this.ctx.storage.list({ prefix: "doku:" }); return [...m.keys()].map(k => k.slice(5)); }
  async dokuHol(id) { const m = await this.ctx.storage.get("doku:" + id); if (!m) return null; const k = []; for (let i = 0; i < m.n; i++) k.push("dokut:" + id + ":" + i);
    const v = await this.ctx.storage.get(k); return k.map(x => v.get(x) || "").join(""); }
  async gueltig(gen) { const c = await this.fgCode(); return !!c && c.gen === +gen ? c.bis : 0; }
  async ansehen(code, wer) {
    const jetzt = Date.now(), fk = "fehl:" + wer;
    const f = (await this.ctx.storage.get(fk)) || { n: 0, t: jetzt }, fa = (await this.ctx.storage.get("fehlAlle")) || { n: 0, t: jetzt };
    if (jetzt - f.t > 15 * 6e4) { f.n = 0; f.t = jetzt; } if (jetzt - fa.t > 36e5) { fa.n = 0; fa.t = jetzt; }
    if (f.n >= 8 || fa.n >= 60) return { ok: false, gesperrt: true };
    const c = await this.fgCode();
    let gleich = !!c && typeof code === "string" && code.length === 6;
    if (gleich) { let d = 0; for (let i = 0; i < 6; i++) d |= code.charCodeAt(i) ^ c.code.charCodeAt(i); gleich = d === 0; }
    if (!gleich) { f.n++; fa.n++; await this.ctx.storage.put({ [fk]: f, fehlAlle: fa }); return { ok: false, rest: Math.max(0, 8 - f.n) }; }
    await this.ctx.storage.delete(fk);
    return { ok: true, bis: c.bis, gen: c.gen };
  }
}
let FG_GEHEIM = null;
async function fgSig(env, bis, gen, name) {
  const ix = fgIdx(env); if (!ix) return null;
  if (!FG_GEHEIM) FG_GEHEIM = await ix.idxGeheim();
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(FG_GEHEIM), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const h = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode("ans|" + bis + "|" + gen + "|" + name));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
}
const fgName = uid => SEITE === "josua" && PW_BESITZER.includes(uid) ? "freigabe" : "fg-" + uid;
/* gültiges Besucher-Cookie? gibt {bis, st} zurück oder null */
async function fgBesucher(req, env) {
  const c = (req.headers.get("cookie") || "").split(/;\s*/).find(x => x.startsWith("pkans=")); if (!c) return null;
  const [bis, gen, name, sig] = c.slice(6).split("."); if (!(+bis > Date.now()) || !gen || !name || !sig) return null;
  const st = fgDO(env, name); if (!st) return null;
  const h = await fgSig(env, bis, gen, name); if (!h || h !== sig) return null;
  try { const b = await st.gueltig(+gen); return b ? { bis: b, st, name } : null; } catch (e) { return null; }
}
async function freigabe(req, env, pfad) {
  const ix = fgIdx(env); if (!ix) return new Response("Nicht gefunden", { status: 404, headers: fgNo });
  /* Besucher */
  if (pfad === "ansehen") {
    if (req.method === "DELETE") return new Response(null, { status: 204, headers: { "set-cookie": FG_WEG, ...fgNo } });
    if (req.method !== "POST") return new Response("Nur POST", { status: 405 });
    let code = ""; try { code = String((await req.json()).code || "").replace(/\D/g, ""); } catch (e) {}
    const ip = req.headers.get("cf-connecting-ip") || "?";
    const wer = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("fg|" + ip)))].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
    const f = await ix.idxFinde(code, wer);
    if (!f.ok) return Response.json({ ok: false, gesperrt: !!f.gesperrt, rest: f.rest }, { status: f.gesperrt ? 429 : 403, headers: fgNo });
    const st = fgDO(env, f.name), r = st ? await st.ansehen(code, wer) : { ok: false };
    if (!r.ok) return Response.json({ ok: false, gesperrt: !!r.gesperrt, rest: r.rest }, { status: r.gesperrt ? 429 : 403, headers: fgNo });
    const sig = await fgSig(env, r.bis, r.gen, f.name); if (!sig) return Response.json({ ok: false }, { status: 503, headers: fgNo });
    const alter = Math.max(1, Math.floor((r.bis - Date.now()) / 1000));
    return Response.json({ ok: true, bis: r.bis }, { headers: { ...fgNo, "set-cookie": `pkans=${r.bis}.${r.gen}.${f.name}.${sig}; Max-Age=${alter}; Path=/; HttpOnly; Secure; SameSite=Strict` } });
  }
  if (pfad === "daten" || ((pfad === "foto" || pfad === "doku") && req.method === "GET")) {
    if (req.method !== "GET") return new Response("Nur GET", { status: 405 });
    const be = await fgBesucher(req, env);
    if (!be) return Response.json({ ok: false, abgelaufen: true }, { status: 401, headers: { ...fgNo, "set-cookie": FG_WEG } });
    const bis = be.bis, st = be.st;
    const u = new URL(req.url);
    if (pfad === "daten") { const s = await st.standHol(); if (!s) return Response.json({ ok: false, leer: true }, { status: 404, headers: fgNo });
      return new Response(`{"ok":true,"bis":${bis},"t":${+s.t || 0},"stand":${s.text || "{}"}}`, { headers: { "content-type": "application/json; charset=utf-8", ...fgNo } }); }
    const id = fgId(u.searchParams.get("id")); if (!id) return new Response("Fehlt", { status: 400, headers: fgNo });
    if (pfad === "foto") { const d = await st.fotoHol(id); return d ? Response.json({ d }, { headers: fgNo }) : new Response("Nicht gefunden", { status: 404, headers: fgNo }); }
    const h = await st.dokuHol(id); return h != null ? new Response(h, { headers: { "content-type": "application/json; charset=utf-8", "x-content-type-options": "nosniff", ...fgNo, "content-security-policy": "default-src 'none'" } }) : new Response("Nicht gefunden", { status: 404, headers: fgNo });
  }
  /* Besitzer: angemeldetes Konto (geprüftes Firebase-Token); auf Josuas Seite nur Josua */
  if (req.method !== "POST") return new Response("Nur POST", { status: 405 });
  if (+(req.headers.get("content-length") || 0) > 13e6) return new Response("Zu gross", { status: 413, headers: fgNo });
  let b = null; try { b = await req.json(); } catch (e) {}
  if (!b || typeof b !== "object") return Response.json({ ok: false }, { status: 400, headers: fgNo });
  let uid = null; try { uid = await pwTokenPruefen(String(b.token || "")); } catch (e) {}
  if (!uid || !/^[A-Za-z0-9]{1,128}$/.test(uid) || (SEITE === "josua" && !PW_BESITZER.includes(uid))) return Response.json({ ok: false }, { status: 403, headers: fgNo });
  const name = fgName(uid), st = fgDO(env, name); if (!st) return Response.json({ ok: false }, { status: 403, headers: fgNo });
  if (pfad === "") {
    if (b.was === "neu") {
      for (let i = 0; i < 5; i++) {
        const r = await st.neu(b.tage), x = await ix.idxSetzen(r.code, name, r.bis, true);
        if (x.ok) return Response.json({ ok: true, ...r }, { headers: fgNo });
        if (x.voll) { await st.weg(); return Response.json({ ok: false, voll: true }, { status: 429, headers: fgNo }); }
      }
      await st.weg(); return Response.json({ ok: false }, { status: 503, headers: fgNo });
    }
    if (b.was === "dauer") { const r = await st.dauer(b.tage); if (r) await ix.idxSetzen(r.code, name, r.bis, false); return Response.json({ ok: !!r, ...(r || {}) }, { headers: fgNo }); }
    if (b.was === "weg") { await st.weg(); await ix.idxWeg(name); return Response.json({ ok: true }, { headers: fgNo }); }
    return Response.json({ ok: true, info: await st.info() }, { headers: fgNo });
  }
  if (pfad === "stand") {
    const d = b.data; if (!d || typeof d !== "object" || Array.isArray(d)) return Response.json({ ok: false }, { status: 400, headers: fgNo });
    const rein = {}; for (const [k, v] of Object.entries(d)) if (/^pk:[A-Za-z0-9_:.-]{1,60}$/.test(k) && typeof v === "string") rein[k] = v;
    const text = JSON.stringify(rein); if (text.length > FG_STAND_MAX) return Response.json({ ok: false, gross: true }, { status: 413, headers: fgNo });
    return Response.json({ ok: await st.standSetzen(text, +b.t || Date.now()) }, { headers: fgNo });
  }
  if (pfad === "fotos") return Response.json({ ok: true, ids: await st.fotoIds(), dokus: await st.dokuIds() }, { headers: fgNo });
  if (pfad === "foto") {
    const id = fgId(b.id), d = String(b.d || "");
    if (!id || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d) || d.length > FG_FOTO_MAX) return Response.json({ ok: false }, { status: 400, headers: fgNo });
    return Response.json({ ok: await st.fotoSetzen(id, d) }, { headers: fgNo });
  }
  if (pfad === "doku") {
    const id = fgId(b.id), h = String(b.html || "");
    if (!id || h.length > FG_DOKU_MAX) return Response.json({ ok: false }, { status: 400, headers: fgNo });
    return Response.json({ ok: await st.dokuSetzen(id, h) }, { headers: fgNo });
  }
  return new Response("Nicht gefunden", { status: 404, headers: fgNo });
}
export class FotoGedaechtnis extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql; this.laufend = new Map(); this.busy = {}; this.MAX_OFFEN = 3000; this.MAX_NEU_TAG = 2000; this.bezSlot = 0; this.bezZeit = 0; this.bezAbstand = BEZ_ABSTAND;
    for (const q of ["CREATE TABLE IF NOT EXISTS foto(u TEXT PRIMARY KEY, k TEXT, q REAL, von TEXT, v INTEGER, t INTEGER)",
      "CREATE TABLE IF NOT EXISTS offen(u TEXT PRIMARY KEY, la TEXT, typ TEXT, prio INTEGER, n INTEGER DEFAULT 0, t INTEGER)",
      "CREATE INDEX IF NOT EXISTS offen_prio ON offen(prio, t)",
      "CREATE TABLE IF NOT EXISTS pflanze(la TEXT PRIMARY KEY, n INTEGER DEFAULT 0, fertig INTEGER DEFAULT 0, t INTEGER, vt INTEGER)",
      "CREATE TABLE IF NOT EXISTS wahl(k TEXT, u TEXT, s REAL, t INTEGER, PRIMARY KEY(k, u))",
      "CREATE TABLE IF NOT EXISTS stand(name TEXT PRIMARY KEY, wert TEXT)",
      /* fertige Fotoliste je Pflanze (Kandidaten mit Quelle und Fotograf), damit ein Steckbrief seine Fotos in einer Anfrage bekommt */
      "CREATE TABLE IF NOT EXISTS liste(la TEXT PRIMARY KEY, j TEXT, t INTEGER)",
      /* Pflanzen, die nicht in der Liste sind (eigene Pflanzen), aber angefragt wurden: werden beim nächsten Suchlauf gesucht */
      "CREATE TABLE IF NOT EXISTS wunsch(la TEXT PRIMARY KEY, typ TEXT, t INTEGER)", "CREATE INDEX IF NOT EXISTS wunsch_t ON wunsch(t)",
      /* Lern-Erinnerung: e = Adresse des Geräts beim Push-Dienst, s = Seite, zeit = Minuten seit Mitternacht (Schweiz), letzt = Tag der letzten Nachricht, f = Fehler in Folge */
      "CREATE TABLE IF NOT EXISTS erinnerung(e TEXT PRIMARY KEY, s TEXT, zeit INTEGER, letzt TEXT, f INTEGER DEFAULT 0, t INTEGER)"]) this.sql.exec(q);
    /* neu: gemerkte Stimmen pro wartendem Foto */
    /* Nachprüfung: foto.g = wie sicher das Urteil ist (1 bis 4), pflanze.np = wann die Fotos dieser Pflanze zuletzt zum Nachprüfen kamen */
    if (this.wert("nach_sp") !== "1") { for (const q of ["ALTER TABLE foto ADD COLUMN g REAL", "ALTER TABLE pflanze ADD COLUMN np INTEGER"]) try { this.sql.exec(q); } catch (e) {} this.setze("nach_sp", "1"); }
    if (this.wert("offen_st") !== "1") { try { this.sql.exec("ALTER TABLE offen ADD COLUMN st TEXT"); } catch (e) {} this.setze("offen_st", "1"); }
    /* einmalig: falsche Pausen von früher löschen (z. B. OVH bis Ende Dezember wegen Zeitpunkt im Header) */
    if (this.wert("pausen_v2") !== "1") { for (const k of KI_LISTE) { this.setze(k.id + "_pause", "0"); this.setze(k.id + "_t_pause", "0"); } this.setze("pausen_v2", "1"); }
  }
  jetzt() { return Date.now(); }
  heute() { return new Date(this.jetzt()).toISOString().slice(0, 10); }
  wert(name) { const r = this.sql.exec("SELECT wert FROM stand WHERE name=?", name).toArray(); return r.length ? r[0].wert : null; }
  setze(name, v) { this.sql.exec("INSERT INTO stand(name, wert) VALUES(?, ?) ON CONFLICT(name) DO UPDATE SET wert=excluded.wert", name, String(v)); }
  json(name, leer) { try { const v = JSON.parse(this.wert(name) || "null"); return v == null ? leer : v; } catch (e) { return leer; } }
  /* Tageszähler. Beim Tageswechsel kommt der alte Tag (klein) in den Verlauf: bis 2 Jahre (VERLAUF_TAGE), eine Zeile.
     g/gn: so viele Fotos waren am Ende des Tages im Gedächtnis (brauchbar / alle geprüften), für die Wachstumskurve. */
  zaehler() {
    const z = this.json("heute", null), d = this.heute(), neu = { d, cf: 0, groq: 0, nacht: 0, neuOffen: 0 };
    if (z && z.d === d) return z;
    if (z && z.d) {
      const v = this.json("verlauf", []).filter(x => x && x.d !== z.d), r = KI_LISTE.reduce((a, k) => a + (+z[k.id] || 0), 0);
      v.push({ d: z.d, f: (+z.cf || 0) + r, cf: +z.cf || 0, r, n: +z.nacht || 0, a: +z.angaben || 0, p: +z.pruefen || 0, w: +z.wahl || 0, e: +z.fehler || 0, h: +z.hit || 0,
        cn: +z.cfFotoN || 0, ce: +z.cfFotoE || 0, ne: Math.round((+z.cfE || 0) * this.cfKal().k), fo: +z.fo || 0, fb: +z.fb || 0, ...(+z.np ? { np: +z.np, npk: +z.npk || 0 } : {}), ...(+z.gb ? { g: +z.gb, gn: +z.gn || 0 } : {}), ...Object.fromEntries(KI_LISTE.filter(k => z[k.id]).map(k => ["k_" + k.id, +z[k.id]])) });
      this.setze("verlauf", JSON.stringify(v.slice(-VERLAUF_TAGE))); this.setze("heute", JSON.stringify(neu));
    }
    return neu;
  }
  zaehle(k, n = 1) { this.zaehleViele({ [k]: n }); }
  /* Seitenaufrufe von Josuas und Nurias Seite: heute, die Tage davor (bis 2 Jahre), gesamt. Nur Zahlen, keine Daten über Personen. */
  aufrufeLesen() {
    const d = this.heute(), a = this.json("aufrufe", null) || { seit: d, total: {}, heute: { d }, tage: [] };
    if (!a.heute || a.heute.d !== d) { if (a.heute && a.heute.d) a.tage = [...(a.tage || []).filter(x => x.d !== a.heute.d), a.heute].slice(-VERLAUF_TAGE); a.heute = { d }; }
    return a;
  }
  aufruf(seite, neu) {
    if (seite !== "josua" && seite !== "nuria") return false;
    const a = this.aufrufeLesen(), plus = (o, k) => { o[k] = (+o[k] || 0) + 1; };
    plus(a.heute, seite); plus(a.total, seite);
    if (neu) { plus(a.heute, seite + "_b"); plus(a.total, seite + "_b"); }
    this.setze("aufrufe", JSON.stringify(a)); return true;
  }
  zaehleViele(o) { const z = this.zaehler(); for (const k of Object.keys(o)) if (o[k]) z[k] = Math.round(((z[k] || 0) + o[k]) * 100) / 100; this.setze("heute", JSON.stringify(z)); }
  /* Faktor Neuronen pro Einheit: geschätzt, bis das Tageslimit einmal erreicht wurde, dann gemessen (gleitender Mittelwert über bis 5 Tage) */
  cfKal() { const k = this.json("cf_kal", null); return k && k.k > 0 ? k : { k: CF_FAKTOR, n: 0 }; }
  cfLeerMelden() {
    if (this.wert("cf_leer") === this.heute()) return;
    const e = +this.zaehler().cfE || 0;
    if (e >= 20) { const a = this.cfKal(), m = CF_NEURONEN / e, w = Math.min(a.n, 4); this.setze("cf_kal", JSON.stringify({ k: a.n ? (a.k * w + m) / (w + 1) : m, n: a.n + 1 })); }
    this.setze("cf_leer", this.heute());
  }
  cfFehler(e) { if (istTagesLimit(e)) this.cfLeerMelden(); else if (istKurzLimit(e)) this.setze("cf_pause", this.jetzt() + 5 * 60e3); else return false; return true; }
  /* Fehler der letzten Stunden: höchstens 20, höchstens alle 5 Sekunden ein Eintrag (Gratis-Grenze beim Schreiben) */
  /* ---- Lern-Erinnerung (Web Push, gratis): Der Schlüssel entsteht hier beim ersten Gebrauch und verlässt das Gedächtnis nie; nur der öffentliche
     Teil geht an den Browser. Verschickt wird eine leere Nachricht: den Text («12 Pflanzen sind wieder dran») schreibt das Gerät selber. */
  async pushSchluessel() {
    const da = this.json("vapid", null); if (da && da.pub && da.jwk) return da;
    const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    /* während des Wartens kann ein zweiter Aufruf schon einen gespeichert haben: der erste gilt */
    const neu = { pub: b64url(new Uint8Array(await crypto.subtle.exportKey("raw", k.publicKey))), jwk: await crypto.subtle.exportKey("jwk", k.privateKey) };
    const jetzt = this.json("vapid", null); if (jetzt && jetzt.pub) return jetzt;
    this.setze("vapid", JSON.stringify(neu)); return neu;
  }
  async erinnerungKey() { return { k: (await this.pushSchluessel()).pub }; }
  /* einschalten oder Zeit ändern; höchstens 60 Geräte insgesamt (zwei Personen brauchen wenige) */
  erinnerungSetzen(e, s, zeit) {
    if (!PUSH_HOSTS.test(e) || e.length > 700 || !Number.isInteger(zeit) || zeit < 360 || zeit > 1410) return { fehler: "ungültig" };
    const da = this.sql.exec("SELECT zeit FROM erinnerung WHERE e=?", e).toArray()[0];
    if (!da && this.sql.exec("SELECT COUNT(*) AS n FROM erinnerung").one().n >= 60) return { fehler: "voll" };
    const { tag, min } = chZeit(this.jetzt());
    /* Zeit heute schon vorbei: erst morgen */
    this.sql.exec("INSERT INTO erinnerung(e, s, zeit, letzt, f, t) VALUES(?, ?, ?, ?, 0, ?) ON CONFLICT(e) DO UPDATE SET s=excluded.s, zeit=excluded.zeit, letzt=excluded.letzt, f=0", e, s, zeit, min >= zeit ? tag : "", this.jetzt());
    this.erinN = null; return { ok: true, zeit };
  }
  erinnerungWeg(e) { this.sql.exec("DELETE FROM erinnerung WHERE e=?", String(e)); this.erinN = null; return { ok: true }; }
  async pushSenden(e, s) {
    const v = await this.pushSchluessel(), kopf = b64url(new TextEncoder().encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
    const text = kopf + "." + b64url(new TextEncoder().encode(JSON.stringify({ aud: new URL(e).origin, exp: Math.floor(this.jetzt() / 1000) + 6 * 3600, sub: PUSH_SEITE[s] || PUSH_SEITE.josua })));
    const key = await crypto.subtle.importKey("jwk", v.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
    const sig = b64url(new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(text))));
    let status = 0; try { status = (await fetch(e, { method: "POST", headers: { authorization: `vapid t=${text}.${sig}, k=${v.pub}`, ttl: "14400", urgency: "normal", "content-length": "0" }, redirect: "manual" })).status; } catch (x) {}
    if (status >= 200 && status < 300) this.sql.exec("UPDATE erinnerung SET f=0 WHERE e=?", e);
    /* 404/410: der Browser hat die Erinnerung ausgeschaltet. Sonst nach 10 Fehlern in Folge aufgeben. */
    else { if (status === 404 || status === 410) this.sql.exec("DELETE FROM erinnerung WHERE e=?", e); else { this.sql.exec("UPDATE erinnerung SET f=f+1 WHERE e=?", e); this.sql.exec("DELETE FROM erinnerung WHERE f >= 10"); this.fehler("Erinnerung", "Push-Dienst antwortet " + (status || "nicht")); } this.erinN = null; }
    return status;
  }
  async erinnerungTest(e, s) {
    if (!PUSH_HOSTS.test(e) || !this.sql.exec("SELECT 1 FROM erinnerung WHERE e=?", e).toArray().length) return { fehler: "unbekannt" };
    const z = this.zaehler(); if ((+z.pushTest || 0) >= 30) return { fehler: "voll" }; this.zaehle("pushTest");
    const st = await this.pushSenden(e, s); return st >= 200 && st < 300 ? { ok: true } : { fehler: "dienst", status: st };
  }
  /* jede Minute vom Cron: wer ist jetzt dran? (höchstens eine Stunde verspätet, einmal pro Tag) */
  async erinnern() {
    if (this.erinN == null) this.erinN = this.sql.exec("SELECT COUNT(*) AS n FROM erinnerung").one().n;
    if (!this.erinN) return 0;
    const { tag, min } = chZeit(this.jetzt());
    const L = this.sql.exec("SELECT e, s FROM erinnerung WHERE zeit <= ? AND zeit > ? AND letzt <> ? LIMIT 20", min, min - 60, tag).toArray();
    for (const x of L) this.sql.exec("UPDATE erinnerung SET letzt=? WHERE e=?", tag, x.e);   /* zuerst merken, dann senden: nie doppelt */
    await Promise.all(L.map(x => this.pushSenden(x.e, x.s))); if (L.length) this.zaehle("push", L.length);
    return L.length;
  }
  /* Konto-Abgleich der Lernseiten: Fehler (und «ok» danach) mit Code und kurzem Text, ohne Daten. Die letzten 40, gleiche Meldung höchstens jede Minute. */
  kontoMeldung(e) {
    const a = this.json("konto_meld", []), now = this.jetzt(), x = { t: now, s: e.s, a: e.a, c: e.c, m: e.m, on: e.on }, l = a[a.length - 1];
    /* «ok» (jedes Gerät einmal am Tag): nur die Zeit pro Seite merken; in die Liste kommt es nur nach einem Fehler dieser Seite */
    if (e.c === "ok") {
      const o = this.json("konto_ok", {}); if (now - (+o[e.s] || 0) >= 60e3) { o[e.s] = now; this.setze("konto_ok", JSON.stringify(o)); }
      const lz = [...a].reverse().find(y => y && y.s === e.s); if (!lz || lz.c === "ok") return true;
    }
    if (l && l.s === x.s && l.a === x.a && l.c === x.c && now - l.t < 60e3) return false;
    a.push(x); this.setze("konto_meld", JSON.stringify(a.slice(-40))); return true;
  }
  fehler(wo, m) {
    const now = this.jetzt(); if (now - (this.fLetzt || 0) < 5e3) return; this.fLetzt = now;
    const f = this.json("fehler", []); f.push({ t: now, wo, m: String(m || "").slice(0, 220) }); this.setze("fehler", JSON.stringify(f.slice(-20))); this.zaehle("fehler");
  }
  kiStand(id) { return this.json("ki_" + id, {}); }
  kiPause(id) { return +(this.wert(id + "_pause") || 0); }
  kiZu(ki, text, ohneBusy, ohneAbstand) {
    if (ki.eingestellt || !ki.url || (ki.secret && !geheim(this.env, ki)) || (text && ki.nurBild) || (!ohneBusy && (this.busy[ki.id] || 0) >= (ki.gleich || 1))) return true;
    /* Text- und Bildmodell haben eigene Grenzen: ein Text-Limit pausiert nur die Texte */
    if (this.kiPause(ki.id) > this.jetzt() || (text && this.kiPause(ki.id + "_t") > this.jetzt())) return true;
    if (ki.tagMax) { const z = this.zaehler(); if ((+z[ki.id] || 0) + (+z[ki.id + "_t"] || 0) >= ki.tagMax) return true; }
    /* bezahlte KI: kurze Pause zwischen zwei Anfragen, damit das Guthaben nicht in wenigen Tagen weg ist */
    if (ki.abstand && !ohneAbstand && this.jetzt() - (+this.wert(ki.id + "_letzt") || 0) < ki.abstand) return true;
    if (!text && this.sub != null && this.sub < 3) return true;
    if (ki.monat) { const s = this.kiStand(ki.id); if (s.m === this.heute().slice(0, 7) && (s.mn || 0) >= ki.monat.anfragen) return true; }
    return false;
  }
  reserveFrei() { return KI_LISTE.some(k => !this.kiZu(k, false, true)); }
  /* KI gerade mit einem anderen Foto beschäftigt: kurz warten statt überspringen (höchstens 20 Sekunden).
     So springt nicht gleich die nächste KI (oder die bezahlte) ein, nur weil eine Gratis-KI eine Sekunde lang besetzt ist. */
  async platz(ki, ohneAbstand) { const g = ki.gleich || 1; for (let i = 0; i < 80 && (this.busy[ki.id] || 0) >= g; i++) await new Promise(r => setTimeout(r, 250));
    if ((this.busy[ki.id] || 0) >= g || (ki.id === "cf" ? this.cfZu() : this.kiZu(ki, false, true, ohneAbstand))) return false;
    this.busy[ki.id] = (this.busy[ki.id] || 0) + 1; return true; } /* Platz reserviert: nach der Anfrage wieder freigeben */
  /* eine Reserve-KI fragen, Header, Tokens und Pausen merken (2 geschriebene Zeilen pro Aufruf) */
  async kiRuf(ki, frage, img, maxTok) {
    this.busy[ki.id] = (this.busy[ki.id] || 0) + 1;
    if (this.sub != null) this.sub -= 2; // höchstens 2 Teilanfragen pro Aufruf (mit Wiederholung bei 400)
    const now = this.jetzt(), mo = this.heute().slice(0, 7);
    if (ki.abstand) this.setze(ki.id + "_letzt", now);
    try {
      const a = await kiFrage(this.env, ki, frage, img, maxTok), s = this.kiStand(ki.id);
      if (s.m !== mo) { s.m = mo; s.mn = 0; }
      s.mn = (s.mn || 0) + 1; s.grund = ""; s.t = now; if (s.reihe) delete s.reihe;
      if (this.kiPause(ki.id) > now) this.setze(ki.id + "_pause", 0); /* klappt wieder (z. B. Gratis-Plan eingeschaltet): Pause sofort aufheben */
      if (Object.keys(a.hdr).length) { s.hdr = a.hdr; s.ht = now; }
      if (img) { s.n = (s.n || 0) + 1; s.tok = (s.tok || 0) + a.tok; }
      /* bezahlte KI: Kosten mitzählen (Tokens × Preis), damit die Übersicht das Guthaben schätzen kann */
      if (ki.bezahlt) s.usd = Math.round(((s.usd || 0) + ((a.tok || ki.tokFoto) * ki.bezahlt.inUSD + 2 * ki.bezahlt.outUSD) / 1e6) * 1e7) / 1e7;
      this.setze("ki_" + ki.id, JSON.stringify(s));
      this.zaehleViele({ [ki.id + (img ? "" : "_t")]: 1, [ki.id + (img ? "_tok" : "_ttok")]: a.tok });
      return a;
    } catch (e) {
      const s = this.kiStand(ki.id); s.grund = e && e.grund || "Fehler"; s.ft = now; let pause = e && e.pauseMs || 10 * 60e3;
      /* immer wieder am Minutenlimit (Z.ai fast den ganzen Tag): jedes Mal doppelt so lange warten, höchstens 15 Minuten. Klappt es, beginnt es von vorne.
         Scheitern mehrere Anfragen gleichzeitig, zählt das nur einmal. */
      if (img && s.grund === "Limit pro Minute") { if (!(this.kiPause(ki.id) > now)) s.reihe = Math.min(5, (s.reihe || 0) + 1); pause = Math.max(pause, Math.min(15 * 60e3, 60e3 * 2 ** ((s.reihe || 1) - 1))); }
      if (e && e.hdr && Object.keys(e.hdr).length) { s.hdr = e.hdr; s.ht = now; }
      this.setze("ki_" + ki.id, JSON.stringify(s));
      /* Text-Fehler mit Grenze pausieren nur die Texte; Schlüssel- und Netzfehler gelten für beides */
      const nurText = !img && /Tages|Monats|Minute/.test(e && e.grund || "");
      this.setze(ki.id + (nurText ? "_t_pause" : "_pause"), now + pause);
      /* bei 402, 4xx und 5xx die Antwort des Anbieters mitschreiben, damit man sieht, was los ist */
      const em = String(e && e.message || ""), ec = em.match(/ (40[0-9]|41\d|42[0-8]|5\d\d) (.+)$/);
      this.fehler("KI", ki.name + ": " + (e && e.grund || em || String(e)) + (ec && ec[2].trim() ? " – " + ec[2].trim().slice(0, 70) : ""));
      return null;
    } finally { this.busy[ki.id]--; }
  }
  /* «Fotos neu prüfen» (Knopf auf der Lernseite): gemerkte Urteile dieser Fotos vergessen, höchstens 10 Mal pro Tag */
  async neuPruefen(b) {
    if ((this.zaehler().neu || 0) >= 10) return { limit: true };
    const us = [...new Set((Array.isArray(b && b.u) ? b.u : []).slice(0, 60).map(String).filter(u => IMG_HOSTS.test(u)))];
    this.zaehle("neu");
    let n = 0; for (const u of us) n += this.sql.exec("DELETE FROM foto WHERE u=? RETURNING u", u).toArray().length;
    return { geloescht: n };
  }
  proben() { return this.json("proben", []); }
  /* Testfotos für «Selber testen»: Fotos, die die Jury sicher beurteilt hat (höchstens 8, selten neu geschrieben) */
  probe(u, la, typ, k) {
    if (!["pflanze", "blatt", "bluete"].includes(k)) return;
    const p = this.proben(); if (p.length >= 8 && (+this.zaehler().cf || 0) % 50) return;
    this.setze("proben", JSON.stringify([...p.filter(x => x.u !== u), { u, la, typ, k }].slice(-8)));
  }
  cfZu() { return this.wert("cf_leer") === this.heute() || +(this.wert("cf_pause") || 0) > this.jetzt(); }
  groqZu() { return this.kiZu(KI_LISTE[0]); }
  lies(urls) {
    const m = new Map();
    for (let i = 0; i < urls.length; i += 90) {
      const part = urls.slice(i, i + 90);
      if (part.length) for (const r of this.sql.exec(`SELECT u, k, q, von, t, g FROM foto WHERE u IN (${part.map(() => "?").join(",")})`, ...part)) m.set(r.u, r);
    }
    return m;
  }
  /* «Foto liess sich nicht laden» kommt oft nur von einem überlasteten Bildserver: nach einem Tag nochmals versuchen */
  liesNeu(urls) { const m = this.lies(urls), alt = this.jetzt() - 864e5; for (const [u, r] of m) if (r.von === "unklar" && !(r.t > alt)) m.delete(u); return m; }
  merke(u, r) {
    this.sql.exec("INSERT INTO foto(u, k, q, von, v, t) VALUES(?, ?, ?, ?, ?, ?) ON CONFLICT(u) DO UPDATE SET k=excluded.k, q=excluded.q, von=excluded.von, v=excluded.v, t=excluded.t, g=NULL",
      u, r.k && r.k !== "x" ? r.k : null, r.q == null ? null : r.q, r.von, URTEIL_V, this.jetzt());
    const weg = this.sql.exec("DELETE FROM offen WHERE u=? RETURNING u", u).toArray().length;
    if (weg && this.nOffen != null) this.nOffen -= weg;
    /* fo/fb: fertig geprüfte Fotos heute (alle / brauchbar). Die Zähler je KI zählen Antworten: jedes Foto braucht mindestens zwei davon. */
    if (r.von !== "unklar") this.zaehleViele({ fo: 1, fb: r.k && r.k !== "x" ? 1 : 0 });
  }
  /* Stimmen merken: hat erst eine KI ein wartendes Foto beurteilt, zählt ihre Stimme beim nächsten Mal mit.
     Dann braucht es nur noch eine zweite KI, statt dass alles von vorne beginnt (spart Kontingent). */
  stimmenLesen(u) {
    try { const r = this.sql.exec("SELECT st FROM offen WHERE u=?", u).toArray(); const v = r.length && r[0].st ? JSON.parse(r[0].st) : this.stNeu && this.stNeu.u === u ? this.stNeu.st : [];
      return Array.isArray(v) ? v.filter(x => x && x.k && x.id && KI_LISTE.some(k => k.id === x.id)).slice(0, 2) : []; } catch (e) { return []; }
  }
  stimmenMerken(u, st) { const j = JSON.stringify(st.slice(0, 2).map(x => ({ k: x.k, id: x.id }))); this.stNeu = { u, st: JSON.parse(j) }; try { this.sql.exec("UPDATE offen SET st=? WHERE u=?", j, u); } catch (e) {} }
  vormerken(u, la, typ, prio) {
    const da = this.sql.exec("SELECT prio FROM offen WHERE u=?", u).toArray();
    if (da.length) { if (prio < da[0].prio) this.sql.exec("UPDATE offen SET prio=?, la=?, typ=? WHERE u=?", prio, la, typ, u); return true; }
    if (this.anzahlOffen() >= this.MAX_OFFEN) return false;
    if (prio === 0) { if (this.zaehler().neuOffen >= this.MAX_NEU_TAG) return false; this.zaehle("neuOffen"); }
    const st = this.stNeu && this.stNeu.u === u ? JSON.stringify(this.stNeu.st) : null;
    this.sql.exec("INSERT INTO offen(u, la, typ, prio, n, t, st) VALUES(?, ?, ?, ?, 0, ?, ?)", u, la, typ, prio, this.jetzt(), st);
    this.nOffen++;
    return true;
  }
  /* Ein Foto beurteilen: alle KIs im Team, die Cloudflare-Jury ist eine davon; null = kein Kontingent frei.
     Eine unbrauchbare Antwort zählt nicht als Stimme: dann kommt die nächste KI. */
  async urteil(la, typ, img, u, start = 0, nach = null) {
    /* Cloudflare entscheidet nur noch allein, wenn keine andere KI einen Schlüssel hat (sonst würde nie ein Foto fertig) */
    const andere = this.cfZu() || KI_LISTE.some(k => !k.eingestellt && k.url && (!k.secret || geheim(this.env, k)));
    if (!andere) { const v = await this.cfStimme(la, typ, img, u); return v ? { k: v.k === "x" ? null : v.k, q: v.q, von: "cf", n: v.n } : null; }
    /* Reserve-KIs arbeiten zusammen: ein Foto gilt erst, wenn zwei dasselbe sagen. Sind sich die ersten zwei uneinig,
       entscheidet eine dritte (Mehrheit); sagen drei etwas anderes, ist das Foto zu unklar und wird aussortiert.
       Ist nur eine KI frei, entscheidet sie nicht allein: das Foto wartet, ihre Stimme wird gemerkt und zählt beim nächsten Mal mit.
       Ausnahme: hat die bezahlte KI (allein: true) abgestimmt und ist keine andere mehr frei, entscheidet sie, damit kein Foto stundenlang wartet. */
    /* nach = Nachprüfung: Stimmen liegen bei der Nachprüfliste, die bezahlte KI macht nie mit */
    const alt = nach ? (nach.st || []).slice(0, 2) : u ? this.stimmenLesen(u) : [], stimmen = [...alt];
    /* Team statt Rangliste: werden mehrere Fotos gleichzeitig geprüft, beginnt jedes bei einer anderen Gratis-KI (start).
       So arbeiten alle freien KIs parallel. Die bezahlte KI kommt zuletzt, damit das Guthaben lange reicht. */
    const gr = [CF_TEAM, ...KI_LISTE.filter(k => !k.allein)], o = ((Math.floor(start) % gr.length) + gr.length) % gr.length;
    const reihe = [...gr.slice(o), ...gr.slice(0, o), ...(nach ? [] : KI_LISTE.filter(k => k.allein))];
    let q = null;
    for (const ki of reihe) {
      if (stimmen.some(x => x.id === ki.id)) continue;
      let k = null;
      if (ki === CF_TEAM) { const v = await this.cfStimme(la, typ, img, u); if (!v) continue; k = v.k; q = v.q; }
      else {
        /* Minutentakt (schicht): die bezahlte KI nimmt mehrere Fotos nacheinander, jedes bekommt seinen Zeitpunkt zugeteilt */
        const lauf = !!ki.allein && this.bezSlot > 0; if (this.kiZu(ki, false, true, lauf)) continue;
        if (lauf) { this.bezSlot--; const t = Math.max(this.jetzt(), this.bezZeit, (+this.wert(ki.id + "_letzt") || 0) + this.bezAbstand), w = t - this.jetzt(); this.bezZeit = t + this.bezAbstand; if (w > 0) await new Promise(r => setTimeout(r, Math.min(w, 2e4))); }
        if (!(await this.platz(ki, lauf))) continue;
        let a; try { a = await this.kiRuf(ki, ki.bildFrage ? ki.bildFrage(la, typ) : qText(la, typ), img, ki.maxBild || 20); } finally { this.busy[ki.id]--; }
        k = a && wkWord(a.text);
        if (!k) { if (a) { const s = this.kiStand(ki.id); s.grund = "unklare Antwort"; this.setze("ki_" + ki.id, JSON.stringify(s)); } continue; }
      }
      stimmen.push({ k, id: ki.id });
      const gleich = stimmen.filter(x => x.k === k);
      if (nach && gleich.length >= 2) return { k: k === "x" ? null : k, q: gleich.some(x => x.id === "cf") ? q : null, von: gleich.map(x => x.id).join("+"), n: stimmen.length };
      if (nach && stimmen.length >= 3) return { k: null, q: null, von: "uneinig", n: stimmen.length };
      if (gleich.length >= 2) { this.zaehle(stimmen.length === 2 ? "rEinig" : "rDritte"); return { k: k === "x" ? null : k, q: gleich.some(x => x.id === "cf") ? q : null, von: gleich.map(x => x.id).join("+"), n: stimmen.length }; }
      if (stimmen.length >= 3) { this.zaehle("rUneinig"); return { k: null, q: null, von: "uneinig", n: stimmen.length }; }
    }
    if (nach) { nach.st = stimmen.slice(0, 2); return null; }
    /* keine zweite KI mehr frei: die bezahlte KI entscheidet allein */
    const bz = stimmen.find(x => KI_LISTE.some(k => k.allein && k.id === x.id));
    if (bz) { this.zaehle("rAllein"); return { k: bz.k === "x" ? null : bz.k, q: null, von: bz.id, n: stimmen.length }; }
    if (stimmen.length) { this.zaehle("rWartet"); if (u && stimmen.length > alt.length) this.stimmenMerken(u, stimmen); }
    return null;
  }
  /* Stimme der Cloudflare-Jury (Clef, bei Unsicherheit Llama 4 Scout, bei Streit Qwen): bis zu 3 Anfragen, sie zählen zur Grenze
     von 50 Teilanfragen pro Aufruf. «nichts Brauchbares» zählt als Stimme «x». null = Cloudflare gerade nicht frei. */
  async cfStimme(la, typ, img, u) {
    if (this.cfZu() || (this.sub != null && this.sub < 4) || !(await this.platz(CF_TEAM))) return null;
    if (this.sub != null) this.sub -= 3;
    let r = null, err = null;
    try { r = await judge(this.env, la, typ, img); } catch (e) { err = e; } finally { this.busy.cf--; }
    if (err) { if (/subrequest/i.test(String(err && err.message || err))) { this.sub = 0; return null; } if (!this.cfFehler(err)) throw err; return null; }
    const e = r.n >= 3 ? 3.5 : r.n; this.zaehleViele({ cf: 1, cfE: e, cfFotoN: 1, cfFotoE: e }); if (u) this.probe(u, la, typ, r.k);
    return { k: r.k || "x", q: r.q, n: r.n };
  }
  /* gleiche URL gleichzeitig nur einmal prüfen */
  async beurteile(u, la, typ, prio, start = 0) {
    if (this.laufend.has(u)) return this.laufend.get(u);
    const p = (async () => {
      let img = null; try { img = await getImg(u); } catch (e) {}
      if (!img) { this.sql.exec("UPDATE foto SET t=? WHERE u=? AND von=?", this.jetzt(), u, "unklar"); return { fehlt: true }; }
      let r; try { r = await this.urteil(la, typ, img, u, start); } catch (e) { this.fehler("Foto-Prüfung", e && e.message || e); return { fehler: true }; }
      if (!r) return { offen: this.vormerken(u, la, typ, prio) };
      this.merke(u, r); return r;
    })();
    this.laufend.set(u, p);
    try { return await p; } finally { this.laufend.delete(u); }
  }
  async pruefen(b) {
    const la = laKey(String(b && b.la || "").trim().slice(0, 80)), typ = String(b && b.typ || "").slice(0, 40);
    const list = Array.isArray(b && b.u) ? b.u.slice(0, 12).map(String) : [];
    const k = new Array(list.length).fill(null), q = new Array(list.length).fill(null);
    if (la.length < 3 || !list.length) return { k, q, n2: 0, hit: 0, offen: 0 };
    const gut = [...new Set(list.filter(u => IMG_HOSTS.test(u)))], mem = this.liesNeu(gut), res = new Map();
    /* Gratis-Grenze: 50 Teilanfragen pro Aufruf. Bilder laden + Reserve-KIs dürfen zusammen höchstens 45 brauchen. */
    this.sub = 45 - gut.filter(u => !mem.has(u)).length;
    let hit = 0, n2 = 0, offen = 0;
    const neu = gut.filter(u => !mem.has(u));
    for (let i = 0; i < neu.length; i += 5) await Promise.all(neu.slice(i, i + 5).map(async (u, j) => { const r = await this.beurteile(u, la, typ, 0, i + j); res.set(u, r); if (r && r.n) n2 += r.n - 1; }));
    list.forEach((u, i) => {
      if (!IMG_HOSTS.test(u)) return;
      const m = mem.get(u); if (m) { k[i] = m.k || (m.von === "unklar" ? null : "x"); q[i] = m.q; hit++; return; }
      const r = res.get(u); if (!r) return;
      if (r.offen) { offen++; return; }
      if (r.von) { k[i] = r.k || "x"; q[i] = r.q == null ? null : r.q; }
    });
    if (hit) this.zaehle("hit", hit);
    return { k, q, n2, hit, offen };
  }
  async holen(urls) {
    const list = Array.isArray(urls) ? urls.slice(0, 40).map(String) : [], m = this.lies(list);
    return { k: list.map(u => m.has(u) ? m.get(u).k || (m.get(u).von === "unklar" ? null : "x") : null), q: list.map(u => m.has(u) ? m.get(u).q : null) };
  }
  /* Karteikarten: unter 2–3 Fotos das beste wählen (Clef-Note), Noten gemerkt */
  async waehlen(b) {
    const la = laKey(String(b && b.la || "").trim().slice(0, 80)), items = Array.isArray(b && b.items) ? b.items.slice(0, 3) : [];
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
          if (v != null) { rated++; this.sql.exec("INSERT OR REPLACE INTO wahl(k, u, s, t) VALUES(?, ?, ?, ?)", k, u, v, this.jetzt()); this.zaehleViele({ wahl: 1, cfE: 1 }); return v; }
        } catch (e) { if (this.cfFehler(e)) limit = true; }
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
    const now = this.jetzt(), frei = !this.cfZu() || this.reserveFrei(), offen = this.anzahlOffen();
    if (nacht && frei && offen >= 8) return { art: "pruefen" };
    const geht = r => r.n < 3 || r.vt < now - 7 * 864e5;
    /* Gab es eben nichts zu suchen, erst in 10 Minuten wieder nachsehen (sonst läse das jede Minute alle Listen, fast 3 Mio. Zeilen am Tag). Ein neuer Wunsch beendet die Ruhe sofort. */
    if (offen < this.MAX_OFFEN && !(this.sucheRuhe > now)) {
      const P = new Map(this.sql.exec("SELECT la, n, fertig, t, vt FROM pflanze").toArray().map(r => [r.la, r]));
      const nimm = w => { this.sql.exec("DELETE FROM wunsch WHERE la=?", w.la); const r = P.get(w.la);
        if (r && r.fertig && this.sql.exec("SELECT 1 FROM liste WHERE la=?", w.la).toArray().length) return null;
        this.versuch(w.la); return { art: "suchen", la: w.la, typ: w.typ || "", wieder: false }; };
      /* zuerst bekannte Pflanzen, die jemand gerade anschaut (die neuste Nachfrage zuerst). Fremde Namen warten höchstens 40, also genügen 41 Zeilen */
      for (const w of this.sql.exec("SELECT la, typ FROM wunsch ORDER BY t DESC LIMIT 41").toArray()) if (BEKANNT.has(w.la)) { const a = nimm(w); if (a) return a; }
      const neu = LISTE.find(p => { const r = P.get(p.la); return !r || (!r.fertig && geht(r)); });
      if (neu) { this.versuch(neu.la); return { art: "suchen", la: neu.la, typ: neu.typ, wieder: false }; }
      /* schon fertig gesuchte Pflanzen ohne fertige Fotoliste: Liste nachholen (nur unbekannte Fotos kommen zur KI) */
      const L = new Set(this.sql.exec("SELECT la FROM liste").toArray().map(x => x.la));
      const ohne = LISTE.find(p => !L.has(p.la) && geht(P.get(p.la) || {}));
      if (ohne) { this.versuch(ohne.la); return { art: "suchen", la: ohne.la, typ: ohne.typ, wieder: false }; }
      const w = this.sql.exec("SELECT la, typ FROM wunsch ORDER BY t LIMIT 1").toArray()[0];
      if (w) { const a = nimm(w); if (a) return a; }
      this.sucheRuhe = now + 600e3;
    }
    if (!nacht || !frei) return { art: "ruhe" };
    if (offen > 0) return { art: "pruefen" };
    const alt = this.sql.exec("SELECT la, n, vt FROM pflanze WHERE fertig=1 AND t < ? ORDER BY t", now - 30 * 864e5).toArray().find(geht);
    if (!alt) return { art: "ruhe" };
    const p = { la: alt.la, typ: typVon(alt.la) };
    this.versuch(p.la);
    return { art: "suchen", la: p.la, typ: p.typ, wieder: true, wenig: this.gutZahl(p.la) < 12 };
  }
  gutZahl(la) { try { const c = JSON.parse(this.sql.exec("SELECT j FROM liste WHERE la=?", la).toArray()[0].j).c, m = this.lies(c.map(x => x.u)); return c.filter(x => (m.get(x.u) || {}).k).length; } catch (e) { return 0; } }
  /* neue Funde zur Fotoliste einer Pflanze dazunehmen (höchstens 60). Wird es zu viel, fallen zuerst aussortierte, dann die schwächsten Fotos weg. Gibt die Zahl der neuen zurück. */
  listeErgaenzen(la, w, cand) {
    let alt = { w: "", c: [] }; try { alt = JSON.parse(this.sql.exec("SELECT j FROM liste WHERE la=?", la).toArray()[0].j); } catch (e) {}
    const A = Array.isArray(alt.c) ? alt.c : [], da = new Set(A.map(x => x.u)), neu = (cand || []).filter(x => x && x.u && !da.has(x.u) && da.add(x.u)).slice(0, 24);
    if (!A.length || !neu.length) { if (!A.length) this.listeMerken(la, w, cand); return neu.length; }
    const m = this.lies(A.map(x => x.u)), wert = x => { const r = m.get(x.u); return !r || (r.von === "unklar" && !r.k) ? 1 : !r.k ? -9 : (x.o ? -2 : 0) + 2 + (r.q == null ? 1 : +r.q); };
    const platz = 60 - neu.length, behalten = A.length <= platz ? A : [...A].sort((p, q) => wert(q) - wert(p)).slice(0, platz), B = new Set(behalten.map(x => x.u));
    this.listeMerken(la, w || alt.w, [...A.filter(x => B.has(x.u)), ...neu]);
    const S = this.json("nach_sum", { seit: this.jetzt(), n: 0, k: 0 }); S.neu = (+S.neu || 0) + neu.length; this.setze("nach_sum", JSON.stringify(S));
    return neu.length;
  }
  /* Fertige Fotoliste je Pflanze. Gemerkt werden nur Kandidaten von den bekannten Foto-Seiten, mit kurzen Textfeldern. */
  listeMerken(la, w, cand) {
    la = String(la || "").trim().slice(0, 80); if (la.length < 3) return false;
    const kurz = (v, n) => typeof v === "string" ? v.slice(0, n) : undefined, url = v => typeof v === "string" && /^https:\/\//.test(v) ? v.slice(0, 600) : undefined;
    const c = (Array.isArray(cand) ? cand : []).filter(x => x && IMG_HOSTS.test(String(x.u || "")) && ["pflanze", "blatt", "bluete"].includes(x.k)).slice(0, 60)
      .map(x => { const o = {}; for (const [f, v] of Object.entries(x).slice(0, 20)) if (f !== "t" && /^[a-z0-9]{1,8}$/i.test(f) && (typeof v === "number" || typeof v === "boolean" || typeof v === "string"))
        o[f] = typeof v !== "string" ? v : /^(u|b|d)$/.test(f) ? url(v) : kurz(v, 160);
        o.u = String(x.u).slice(0, 600); o.z = x.z ? 1 : 0; return o; });
    if (!c.length) return false;
    this.sql.exec("INSERT INTO liste(la, j, t) VALUES(?, ?, ?) ON CONFLICT(la) DO UPDATE SET j=excluded.j, t=excluded.t", la, JSON.stringify({ w: kurz(w, 300) || "", c }), this.jetzt());
    return true;
  }
  /* Steckbrief: fertige Fotoliste aus der gemerkten Liste und den Urteilen im Gedächtnis (gleiche Regeln wie auf der Seite).
     Unbekannte Pflanze: merken, der nächste Suchlauf sucht sie; die Seite sucht dann selber. */
  liste(b) {
    const la = laKey(String(b && b.la || "").trim().slice(0, 80)), typ = String(b && b.typ || "").slice(0, 40);
    if (la.length < 3 || !/^[\p{L}][\p{L}\p{M} .×x'’‘"()-]{2,79}$/u.test(la)) return { fehlt: true };
    let row = this.sql.exec("SELECT j, t FROM liste WHERE la=?", la).toArray()[0], nurArt = false;
    if (!row) {
      /* höchstens 10 neue Wünsche pro Tag und 40 wartende: so kann niemand mit vielen Namen die KI leer laufen lassen */
      const tag = this.heute(), [wt, wn] = String(this.wert("wunsch_tag") || "").split("|");
      const heute = wt === tag ? +wn || 0 : 0;
      const da = this.sql.exec("SELECT t FROM wunsch WHERE la=?", la).toArray()[0], now = this.jetzt();
      if (BEKANNT.has(la)) {   /* bekannte Pflanzen: ohne Tagesgrenze, und wer gerade nachfragt, kommt zuerst dran */
        const p = this.sql.exec("SELECT n, vt FROM pflanze WHERE la=?", la).toArray()[0];
        if (!da && !(p && p.n >= 3 && p.vt > now - 7 * 864e5)) { this.sql.exec("INSERT INTO wunsch(la, typ, t) VALUES(?, ?, ?)", la, BEKANNT.get(la), now); this.sucheRuhe = 0; }
        else if (da && now - da.t > 600e3) this.sql.exec("UPDATE wunsch SET t=? WHERE la=?", now, la);
      } else if (!da && heute < 10 && this.sql.exec("SELECT la FROM wunsch").toArray().filter(x => !BEKANNT.has(x.la)).length < 40) {
        this.sql.exec("INSERT INTO wunsch(la, typ, t) VALUES(?, ?, ?)", la, typ, now); this.setze("wunsch_tag", tag + "|" + (heute + 1)); this.sucheRuhe = 0; }
      /* Sorte noch nicht nachgeschlagen: solange die Fotos der Art zeigen (die Seite fragt morgen nochmals) */
      const m = /^(.+?)\s+'/.exec(la); if (m) row = this.sql.exec("SELECT j, t FROM liste WHERE la=?", m[1]).toArray()[0];
      if (!row) return { fehlt: true };
      nurArt = true;
    }
    let j = null; try { j = JSON.parse(row.j); } catch (e) {}
    const cand = (j && Array.isArray(j.c) ? j.c : []).map(x => nurArt ? { ...x, o: 1 } : x), m = this.lies(cand.map(x => x.u));
    const out = { w: j && j.w || "", v: 1, s2: 1, pflanze: [], blatt: [], bluete: [] };
    const clean = ({ z, k, ...x }) => { for (const f in x) if (x[f] === undefined) delete x[f]; return x; };
    let offen = nurArt ? 1 : 0;
    cand.forEach(x => { const r = m.get(x.u);
      if (!r || (r.von === "unklar" && !r.k)) { offen++; return; }
      if (!r.k || !out[r.k]) return;
      const c = clean({ ...x }); if (r.q != null) c.q = r.q; out[r.k].push(c); });
    for (const k of ["pflanze", "blatt", "bluete"]) { const L = out[k].map((x, i) => [x, i]); L.sort((a, b) => ((a[0].o || 0) - (b[0].o || 0)) || ((b[0].q ?? -1) - (a[0].q ?? -1)) || a[1] - b[1]); out[k] = L.map(a => a[0]); }
    if (offen) cand.forEach(x => { const r = m.get(x.u); if ((!r || r.von === "unklar") && x.z && out[x.k].length < 3) out[x.k].push(clean({ ...x })); });
    this.zaehle("liste");
    return { out, offen, t: row.t };
  }
  /* Kandidaten einer nachgeschlagenen Pflanze vormerken: nur Fotos, die noch kein Urteil haben (neu: Vorrang 1, Wiederholung: Vorrang 2).
     Fotos mit Urteil kommen hier nie nochmals, die schaut die Nachprüfung an. */
  async vormerkenPflanze(la, typ, cand, wieder) {
    la = String(la || "").slice(0, 80); typ = String(typ || "").slice(0, 40);
    const us = [...new Set((Array.isArray(cand) ? cand : []).map(x => String(x && x.u || "")).filter(u => IMG_HOSTS.test(u)))];
    const mem = this.liesNeu(us);
    let neu = 0;
    for (const u of us) if (!mem.has(u) && this.vormerken(u, la, typ, wieder ? 2 : 1)) neu++;
    const now = this.jetzt();
    this.sql.exec("INSERT INTO pflanze(la, n, fertig, t, vt) VALUES(?, 0, 1, ?, ?) ON CONFLICT(la) DO UPDATE SET n=0, fertig=1, t=excluded.t, vt=excluded.vt", la, now, now);
    return { neu };
  }
  /* Tag: alle 5 Minuten wartende Fotos prüfen, wenn eine KI frei ist (die Gratis-Grenzen erneuern sich laufend, so bleibt nichts liegen) */
  async tagschicht() { if (!this.anzahlOffen() || (this.cfZu() && !this.reserveFrei())) return { art: "ruhe" }; const r = await this.schicht(); this.zaehle("tagGeprueft", r.geprueft || 0); return { art: "pruefen", ...r }; }
  /* Nacht und Tagesprüfung: bis 8 Fotos gleichzeitig aus der Warteschlange prüfen (jedes bei einer anderen KI beginnend); Bild 3-mal nicht ladbar oder Fehler → «unklar» */
  /* welche wartenden Fotos kommen jetzt wirklich weiter? Nur die werden geladen (vorher jede Minute die gleichen 8, meist umsonst).
     Zwei Stimmen braucht ein Foto: st = schon da, neu = Gratis-KIs, die jetzt frei sind und es noch nicht gesehen haben. Fehlt eine, springt für bez Fotos die bezahlte KI ein.
     Ein Foto ganz ohne Stimme sammelt auch dann schon die erste. */
  schichtWahl() {
    const frei = [...(this.cfZu() ? [] : ["cf"]), ...KI_LISTE.filter(k => !k.allein && !this.kiZu(k, false, true)).map(k => k.id)];
    let bez = KI_LISTE.some(k => k.allein && !this.kiZu(k, false, true, true)) ? BEZ_LAUF : 0; this.bezSlot = bez;
    const L = [], allein = !KI_LISTE.some(k => !k.eingestellt && k.url && (!k.secret || geheim(this.env, k)));
    for (const r of this.sql.exec("SELECT u, la, typ, n, st FROM offen ORDER BY prio, t LIMIT 80").toArray()) {
      if (L.length >= 8) break;
      let ids = []; try { ids = (JSON.parse(r.st || "[]") || []).map(x => x && x.id); } catch (e) {}
      const neu = frei.filter(id => !ids.includes(id)).length;
      if (neu && (ids.length + neu >= 2 || allein)) L.push(r); else if (bez > 0) { bez--; L.push(r); } else if (neu && !ids.length) L.push(r);
    }
    return L;
  }
  async schicht() {
    if (this.cfZu() && !this.reserveFrei()) return { geprueft: 0, offen: this.anzahlOffen(), ruhe: true };
    const rows = this.schichtWahl(); if (!rows.length) { this.bezSlot = 0; return { geprueft: 0, offen: this.anzahlOffen(), ruhe: true }; }
    this.sub = 45 - rows.length;
    let geprueft = 0;
    await Promise.all(rows.map(async (r, i) => {
      if (this.laufend.has(r.u)) return;
      const p = (async () => {
        const fehl = () => { if (r.n + 1 >= 3) this.merke(r.u, { k: null, q: null, von: "unklar" }); else this.sql.exec("UPDATE offen SET n=n+1 WHERE u=?", r.u); };
        let img = null; try { img = await getImg(r.u); } catch (e) {}
        if (!img) { fehl(); return null; }
        let x = null; try { x = await this.urteil(r.la, r.typ, img, r.u, i); } catch (e) { this.fehler("Nachtschicht", e && e.message || e); fehl(); return null; }
        if (x) { this.merke(r.u, x); geprueft++; this.zaehle("nacht"); }
        return x;
      })();
      this.laufend.set(r.u, p);
      try { await p; } finally { this.laufend.delete(r.u); }
    }));
    this.bezSlot = 0;
    return { geprueft, offen: this.anzahlOffen() };
  }
  /* ---- Nachprüfung: Die KIs schauen alte Fotos immer wieder an. So korrigieren bessere Modelle mit der Zeit frühere Fehler. ----
     Sicherheit g: zwei einige KIs = 2, eine allein = 1. Bestätigt die Nachprüfung das Urteil, wächst g (bis 4). Widerspricht sie, sinkt g um 2;
     bei 0 oder weniger gilt das neue Urteil. Ein mehrfach bestätigtes Urteil fällt also erst, wenn zwei Nachprüfungen hintereinander widersprechen. */
  nachUrteil(alt, neu) {
    const g = +alt.g > 0 ? +alt.g : /\+/.test(alt.von || "") ? 2 : 1, ak = alt.k || null, nk = neu.k || null;
    if (neu.von === "uneinig") return { k: ak, q: alt.q, von: alt.von, g: Math.max(1, g - 0.5), neu: false };
    if (ak === nk) return { k: ak, q: neu.q != null ? neu.q : alt.q, von: neu.von, g: Math.min(4, g + 1), neu: false };
    return g - 2 > 0 ? { k: ak, q: alt.q, von: alt.von, g: g - 2, neu: false } : { k: nk, q: neu.q, von: neu.von, g: 2, neu: true };
  }
  /* Nachprüfliste füllen: die Pflanze, deren Fotos am längsten nicht nachgeprüft wurden */
  nachListe() {
    const now = this.jetzt(); if (+(this.wert("nach_pause") || 0) > now) return [];
    const P = this.sql.exec("SELECT la, np FROM pflanze WHERE fertig=1").toArray().sort((a, b) => (+a.np || 0) - (+b.np || 0)).slice(0, 12);
    for (const p of P) {
      this.sql.exec("UPDATE pflanze SET np=? WHERE la=?", now, p.la);
      let c = []; try { c = JSON.parse(this.sql.exec("SELECT j FROM liste WHERE la=?", p.la).toArray()[0].j).c || []; } catch (e) {}
      const m = this.lies(c.map(x => x.u)), typ = typVon(p.la);
      const L = c.map(x => m.get(x.u)).filter(r => r && r.von !== "unklar" && r.von !== "weg" && r.t < now - NACH_ALT).sort((a, b) => a.t - b.t).map(r => ({ u: r.u, la: p.la, typ, n: 0 }));
      if (L.length) { this.setze("nach_liste", JSON.stringify(L)); return L; }
    }
    /* die ganze Runde war in den letzten 12 Stunden dran und nichts ist alt genug: ein paar Stunden Ruhe */
    if (!P.length || (+P[0].np || 0) > now - 12 * 36e5) this.setze("nach_pause", String(now + 4 * 36e5));
    return [];
  }
  /* neben = auch wenn neue Fotos warten (dann höchstens NACH_NEBEN pro Tag): so stehen die alten nicht wochenlang still, während viele neue Pflanzen dazukommen */
  async nachschicht(nacht, neben) {
    const wartet = this.anzahlOffen() > 0; if (this.nachLaeuft || wartet && !neben) return { art: "ruhe" };
    /* ein Urteil braucht zwei KIs: ist nur eine frei, würde ihre Stimme verpuffen (ausser für Fotos, die schon eine haben) */
    const frei = [...(this.cfZu() ? [] : ["cf"]), ...KI_LISTE.filter(k => !k.allein && !this.kiZu(k, false, true)).map(k => k.id)]; if (!frei.length) return { art: "ruhe" };
    const z = this.zaehler(), rest = (wartet ? NACH_NEBEN : nacht ? NACH_MAX : NACH_TAG) - (+z.np || 0); if (rest <= 0) return { art: "ruhe" };
    this.nachLaeuft = true;
    try {
      let L = this.json("nach_liste", []); if (!Array.isArray(L) || !L.length) L = this.nachListe();
      const geht = x => new Set([...(x.st || []).map(v => v.id), ...frei]).size >= 2;
      const jetzt = L.filter(geht).slice(0, Math.min(8, rest)), dran = new Set(jetzt), bleibt = L.filter(x => !dran.has(x)); if (!jetzt.length) return { art: "ruhe" };
      this.sub = 45 - jetzt.length;
      let n = 0, korr = 0;
      await Promise.all(jetzt.map(async (x, i) => {
        const alt = this.lies([x.u]).get(x.u); if (!alt || this.laufend.has(x.u)) return;
        let img = null; try { img = await getImg(x.u); } catch (e) {}
        if (!img) { if (await fotoGibtsNicht(x.u)) { this.nachMerken(x, alt, { k: null, q: null, von: "weg", g: 1, neu: !!alt.k }); n++; if (alt.k) korr++; } return; }
        let r = null; try { r = await this.urteil(x.la, x.typ, img, x.u, i, x); } catch (e) { this.fehler("Nachprüfung", e && e.message || e); }
        /* inzwischen keine zweite KI mehr frei: Stimme behalten und später weiter, nach 6 Versuchen bleibt das alte Urteil */
        if (!r) { if (++x.n < 6) bleibt.push(x); return; }
        const neu = this.nachUrteil(alt, r); this.nachMerken(x, alt, neu); n++; if (neu.neu) korr++;
      }));
      this.setze("nach_liste", JSON.stringify(bleibt));
      if (n) { this.zaehleViele({ np: n, npk: korr }); const S = this.json("nach_sum", { seit: this.jetzt(), n: 0, k: 0 }); S.n += n; S.k += korr; this.setze("nach_sum", JSON.stringify(S)); }
      return { art: "nach", geprueft: n, korrigiert: korr, la: jetzt[0].la };
    } finally { this.nachLaeuft = false; }
  }
  nachMerken(x, alt, r) {
    this.sql.exec("UPDATE foto SET k=?, q=?, von=?, g=?, v=?, t=? WHERE u=?", r.k, r.q == null ? null : r.q, r.von, r.g, URTEIL_V, this.jetzt(), x.u);
    if (!r.neu) return;
    const L = this.json("nach_log", []); L.push({ t: this.jetzt(), la: x.la, a: alt.k || "", b: r.von === "weg" ? "weg" : r.k || "" }); this.setze("nach_log", JSON.stringify(L.slice(-12)));
  }
  /* Texte (Angaben ausfüllen, «Stimmt etwas nicht?»): Cloudflare läuft im Worker; hier wird gezählt,
     ein Cloudflare-Limit gemerkt und bei Limit die Reserve-KIs gefragt */
  async text(b) {
    const art = b && ["pruefen", "fragen", "korrektur"].includes(b.art) ? b.art : "angaben";
    if (b && b.cfFehler) this.cfFehler(String(b.cfFehler));
    if (b && b.cfOk) { this.zaehleViele({ [art]: 1, cfE: CF_E[art] || CF_E.angaben, [art + "Cf"]: 1 }); return { ok: true }; }
    const p = String(b && b.prompt || "").slice(0, 24000);
    /* öffentlich erreichbar: höchstens 100 Reserve-Texte pro Tag, damit genug für die Fotos bleibt */
    if (p && (+this.zaehler().reserveText || 0) >= RESERVE_TEXT_MAX) { this.zaehle(art + "Leer"); return null; }
    this.sub = null;
    if (p) for (const ki of KI_LISTE) {
      if (this.kiZu(ki, true) || (b && b.ohne === ki.id)) continue;
      const a = await this.kiRuf(ki, p, null, 1500);
      if (a && a.text) { this.zaehleViele({ ...(b.nebenbei ? {} : { [art]: 1 }), reserveText: 1 }); return { text: a.text, von: ki.id }; }
    }
    if (!(b && b.nebenbei)) this.zaehle(art + "Leer");
    /* Macht eine nur kurz Pause (Abstand der bezahlten, Minutenlimit)? Dann sagt es, in wie vielen Sekunden sie wieder frei ist. */
    const now = this.jetzt(), z = this.zaehler(), mo = this.heute().slice(0, 7), dann = KI_LISTE.filter(k => !k.eingestellt && !k.nurBild && k.url && (!k.secret || geheim(this.env, k)) && !(b && b.ohne === k.id)
      && !(k.tagMax && (+z[k.id] || 0) + (+z[k.id + "_t"] || 0) >= k.tagMax) && !(k.monat && this.kiStand(k.id).m === mo && (this.kiStand(k.id).mn || 0) >= k.monat.anfragen))
      .map(k => Math.max(this.kiPause(k.id), this.kiPause(k.id + "_t"), k.abstand ? (+this.wert(k.id + "_letzt") || 0) + k.abstand : 0)), sek = Math.ceil((Math.min(...dann) - now) / 1000);
    return p && sek <= 90 ? { warte: Math.max(3, sek) } : null;
  }
  /* letzter Lauf der Nacht-/Tagschicht (eine Zeile pro Takt) */
  lauf(nacht, info) {
    this.setze(nacht ? "lauf_nacht" : "lauf_tag", JSON.stringify({ t: this.jetzt(), ...info }));
    /* einmalig: «nichts Brauchbares» war bei wenigen alten Urteilen als Art «x» gespeichert; hängende Pflanzen dürfen sofort nochmals */
    if (this.wert("aufgeraeumt") !== "2") try { this.sql.exec("UPDATE foto SET k=NULL WHERE k='x'"); this.sql.exec("UPDATE pflanze SET n=0, vt=0 WHERE fertig=0");
      /* Sortengruppen, die bisher nur Fotos der Gattung hatten (z. B. alle Begonien dieselben): neu nachschlagen */
      for (const la of new Set([...Object.keys(WK_ALIAS), ...Object.keys(WK_ZUERST), ...LISTE.map(x => x.la).filter(la => la.includes("'"))])) { this.sql.exec("DELETE FROM liste WHERE la=?", la); this.sql.exec("DELETE FROM pflanze WHERE la=?", la); }
      /* Arten, die nur noch mit ihrer Sorte in der Liste stehen: nicht mehr einzeln wiederholen (ihre Fotos bleiben als Reserve) */
      const inL = new Set(LISTE.map(x => x.la)); for (const x of LISTE) { const m = /^(.+?)\s+'/.exec(x.la); if (m && !inL.has(m[1])) this.sql.exec("DELETE FROM pflanze WHERE la=?", m[1]); }
      this.setze("aufgeraeumt", "2"); this.standZuletzt = null; this.sucheRuhe = 0; } catch (e) {}
    if (this.wert("verlauf_alt_v") !== "2") try { this.verlaufNachzaehlen(); } catch (e) {}
    return true;
  }
  /* Einmalig: Die fertig geprüften Fotos pro Tag werden erst seit dem 22.12.2026 gezählt (vorher nur die Antworten der KIs).
     Die Tage davor aus dem Foto-Gedächtnis nachzählen: Fotos mit diesem Prüfdatum (n) und davon brauchbar (b). */
  verlaufNachzaehlen() {
    const tage = this.sql.exec("SELECT substr(datetime(t / 1000, 'unixepoch'), 1, 10) AS d, COUNT(*) AS n, SUM(k IS NOT NULL AND k <> '') AS b FROM foto WHERE t > 0 AND von <> 'unklar' GROUP BY d ORDER BY d").toArray()
      .map(x => ({ d: String(x.d || ""), n: +x.n || 0, b: +x.b || 0 })).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.d)).slice(-VERLAUF_TAGE);
    this.setze("verlauf_alt", JSON.stringify({ t: this.jetzt(), tage })); this.setze("verlauf_alt_v", "2");
    return tage.length;
  }
  /* «Selber testen» auf der KI-Übersicht: streng gedrosselt (20 pro Tag, 15 Sekunden Abstand) */
  async test(b) {
    const z = this.zaehler(), now = this.jetzt(), id = String(b && b.ki || ""), art = b && b.art === "text" ? "text" : "foto";
    const ki = KI_LISTE.find(k => k.id === id), name = id === "cf" ? "Cloudflare" : ki ? ki.name : "";
    if (!name) return { fehler: "Diese KI gibt es nicht." };
    if ((z.tests || 0) >= TEST_MAX) return { fehler: `Heute wurden schon ${TEST_MAX} Tests gemacht. Morgen geht es wieder.` };
    if (ki && ki.eingestellt) return { fehler: `${name} ist seit ${ki.eingestellt} eingestellt.` };
    if (ki && ki.secret && !geheim(this.env, ki)) return { fehler: `Für ${name} ist noch kein Schlüssel eingetragen.` };
    if (ki && ki.nurBild && art === "text") return { fehler: `${name} kann nur Fotos anschauen, keine Texte. Bitte «Testfoto» wählen.` };
    /* Pause wegen Gratis-Plan oder Schlüssel: Test trotzdem erlauben, damit man nach dem Einschalten sofort sieht, ob es geht */
    /* nur bei echten Limits nicht testen; nach Fehlern (402, Schlüssel, Störung, Modell) soll man sofort wieder prüfen können */
    if (ki && this.kiPause(id) > now && /limit/i.test(this.kiStand(id).grund || "")) return { fehler: `${name} ist am Limit: ${this.kiStand(id).grund}.` };
    if (!ki && this.cfZu()) return { fehler: "Cloudflare ist für heute am Limit." };
    if (now - (+this.wert("test_t") || 0) < TEST_ABSTAND) return { fehler: "Bitte 15 Sekunden warten bis zum nächsten Test." };
    const P = this.proben(), probe = P.length ? P[(z.tests || 0) % P.length] : null;
    if (art === "foto" && !probe) return { fehler: "Noch kein Testfoto da: die Jury muss zuerst ein Foto sicher beurteilen." };
    this.setze("test_t", now); this.zaehle("tests"); this.sub = null;
    const t0 = Date.now(), aus = { ki: id, name, art };
    try {
      if (art === "text") {
        let text = "";
        if (!ki) { text = textOf(await this.env.AI.run(FREE_MODELS[1], { messages: [{ role: "user", content: TEST_TEXT }], max_tokens: 30, temperature: 0 })); this.zaehleViele({ cfE: 1 }); }
        else { const a = await this.kiRuf(ki, TEST_TEXT, null, 60); if (!a) return { ...aus, fehler: `${name}: ${this.kiStand(id).grund || "keine Antwort"}`, ms: Date.now() - t0 }; text = a.text; }
        text = String(text || "").replace(/\s+/g, " ").trim().slice(0, 120);
        return { ...aus, frage: "Acer campestre auf Deutsch?", antwort: text, erwartet: "Feldahorn", richtig: /feld[\s-]?ahorn/i.test(text), ms: Date.now() - t0 };
      }
      let img = null; try { img = await getImg(probe.u); } catch (e) {}
      if (!img) return { ...aus, fehler: "Das Testfoto liess sich nicht laden.", ms: Date.now() - t0 };
      let k = null;
      if (!ki) { const r = await judge(this.env, probe.la, probe.typ, img); k = r.k; this.zaehleViele({ cfE: r.n >= 3 ? 3.5 : r.n }); }
      else { const a = await this.kiRuf(ki, ki.bildFrage ? ki.bildFrage(probe.la, probe.typ) : qText(probe.la, probe.typ), img, ki.maxBild || 20); if (!a) return { ...aus, fehler: `${name}: ${this.kiStand(id).grund || "keine Antwort"}`, ms: Date.now() - t0 }; k = wkWord(a.text); aus.roh = String(a.text || "").replace(/\s+/g, " ").trim().slice(0, 120); }
      return { ...aus, la: probe.la, u: probe.u, antwort: k || "unklar", erwartet: probe.k, richtig: k === probe.k, ms: Date.now() - t0 };
    } catch (e) {
      if (!ki) this.cfFehler(e);
      return { ...aus, fehler: name + ": " + String(e && e.message || e).slice(0, 80), ms: Date.now() - t0 };
    }
  }
  /* mehr Zahlen für die KI-Übersicht: wird mit stand() zusammen höchstens jede Minute gezählt. fz = die eine Foto-Abfrage aus stand() */
  mehrZahlen(now, fz) {
    const T = 864e5, N = x => +x || 0, arten = {}, von = {}, a = { d: 0, w: 0, m: 0, alt: 0, qs: 0, qn: 0 };
    for (const x of fz || []) {
      const k = x.k || "", v = String(x.von || "");
      arten[k] = (arten[k] || 0) + N(x.n); von[v] = (von[v] || 0) + N(x.n);
      a.d += N(x.d); a.w += N(x.w); a.m += N(x.m); a.qs += N(x.qs); a.qn += N(x.qn);
      if (N(x.alt) && (!a.alt || N(x.alt) < a.alt)) a.alt = N(x.alt);
    }
    const p = this.sql.exec("SELECT COUNT(*) AS cnt, SUM(fertig = 1 AND t >= ?) AS w, SUM(fertig = 1 AND t >= ?) AS d, SUM(fertig = 1 AND t < ?) AS faellig, SUM(fertig = 0) AS versucht, MAX(t) AS letzte FROM pflanze", now - 7 * T, now - T, now - 30 * T).one();
    const offen = this.sql.exec("SELECT prio, typ, COUNT(*) AS cnt, MIN(t) AS alt, SUM(n > 0) AS wieder FROM offen GROUP BY prio, typ").toArray().map(x => ({ p: N(x.prio), typ: String(x.typ || ""), n: N(x.cnt), alt: N(x.alt), wieder: N(x.wieder) }));
    const w = this.sql.exec("SELECT COUNT(*) AS cnt, COUNT(DISTINCT k) AS k FROM wahl").one();
    /* Pflanzen, zu denen nach drei Versuchen keine Fotos gefunden wurden (nächster Versuch nach 7 Tagen) */
    const haengt = this.sql.exec("SELECT la, vt FROM pflanze WHERE fertig=0 AND n >= 3 LIMIT 40").toArray().filter(x => typeof BEKANNT !== "undefined" && BEKANNT.has(x.la)).map(x => ({ la: String(x.la), vt: N(x.vt) }));
    return { haengt, arten: Object.entries(arten).map(([k, n]) => ({ k, n })), von: Object.entries(von).map(([v, n]) => ({ v, n })),
      alter: { d: a.d, w: a.w, m: a.m, alt: a.alt, q: a.qn ? Math.round(a.qs / a.qn * 100) / 100 : null, qn: a.qn },
      pfl: { n: N(p.cnt), w: N(p.w), d: N(p.d), faellig: N(p.faellig), versucht: N(p.versucht), letzte: N(p.letzte) }, offen, wahl: { n: N(w.cnt), k: N(w.k) } };
  }
  async stand() {
    /* öffentlich erreichbar: die teuren Zählungen höchstens jede Minute und 50-mal pro Tag (Gratis-Grenze), sonst die letzten Zahlen */
    const now = this.jetzt();
    let t = this.standZuletzt;
    if (!t || (now - t.zeit >= 60e3 && !(this.zaehler().stand >= 50))) {
      this.zaehle("stand");
      const c = q => this.sql.exec(q).one().n;
      /* ein Durchgang: Fotos je Quelle (Rechnername der Adresse), daraus auch die Summen */
      const T = 864e5, fz = this.sql.exec("SELECT substr(u, 9, instr(substr(u, 9), '/') - 1) AS h, k, von, COUNT(*) AS n, SUM(t >= ?) AS d, SUM(t >= ?) AS w, SUM(t >= ?) AS m, MIN(t) AS alt, SUM(q) AS qs, COUNT(q) AS qn FROM foto GROUP BY h, k, von", now - T, now - 7 * T, now - 30 * T).toArray();
      const qm = new Map(); for (const x of fz) { const q = qm.get(x.h) || { h: x.h, n: 0, b: 0 }; q.n += +x.n || 0; if (x.k) q.b += +x.n || 0; qm.set(x.h, q); }
      const quellen = [...qm.values()];
      const f = { a: quellen.reduce((x, q) => x + q.b, 0), b: quellen.reduce((x, q) => x + q.n, 0) };
      /* fertig = nachgeschlagen; wartend = davon Pflanzen, deren Fotos noch auf die KI warten */
      { const z0 = this.zaehler(); if (z0.gb !== f.a || z0.gn !== f.b) { z0.gb = f.a; z0.gn = f.b; this.setze("heute", JSON.stringify(z0)); } }
      t = this.standZuletzt = { zeit: now, quellen, fotos: f.a, unklar: f.b - f.a, fertig: inListe(this.sql.exec("SELECT la FROM pflanze WHERE fertig=1").toArray()),
        dazu: this.sql.exec("SELECT la FROM pflanze UNION SELECT la FROM wunsch").toArray().filter(x => KATALOG.has(x.la)).length,
        wartend: c("SELECT COUNT(*) AS n FROM pflanze WHERE fertig=1 AND la IN (SELECT la FROM offen)") };
      try { t.extra = this.mehrZahlen(now, fz); } catch (e) { t.extra = null; }
    }
    const s = { zeit: t.zeit, quellen: t.quellen, fotos: t.fotos, unklar: t.unklar, offen: this.anzahlOffen(),
      pflanzen: { fertig: t.fertig, wartend: t.wartend, total: typeof LISTE === "undefined" ? 0 : LISTE.length + (+t.dazu || 0) },
      heute: this.zaehler(), cfLeer: this.wert("cf_leer") === this.heute(), cfPause: +(this.wert("cf_pause") || 0), groqPause: +(this.wert("groq_pause") || 0), groqSchluessel: !!this.env.GROQ_API_KEY, aufrufe: this.aufrufeLesen() };
    /* Zahlen für die KI-Übersicht: jede KI, Cloudflare-Messung, Verlauf, Fehler, letzte Läufe */
    const z = s.heute, mo = this.heute().slice(0, 7), verlauf = this.json("verlauf", []), kal = this.cfKal();
    s.kis = KI_LISTE.map(ki => {
      const k = this.kiStand(ki.id);
      return { id: ki.id, name: ki.name, eingestellt: ki.eingestellt || null, schluessel: ki.secret ? !!geheim(this.env, ki) : null, pause: this.kiPause(ki.id), grund: k.grund || "", usd: k.usd || 0, guthaben: ki.bezahlt ? +this.env.GEMINI_GUTHABEN || ki.bezahlt.guthaben : 0,
        hdr: k.hdr || {}, ht: k.ht || 0, t: k.t || 0, heute: +z[ki.id] || 0, texte: +z[ki.id + "_t"] || 0, tokHeute: +z[ki.id + "_tok"] || 0, monat: k.m === mo ? k.mn || 0 : 0, n: k.n || 0, tok: k.tok || 0 };
    });
    const vv = verlauf.slice(-14);
    s.cf = { einheiten: +z.cfE || 0, kal: kal.k, kalN: kal.n, fotoN: vv.reduce((a, v) => a + (+v.cn || 0), 0) + (+z.cfFotoN || 0), fotoE: vv.reduce((a, v) => a + (+v.ce || 0), 0) + (+z.cfFotoE || 0) };
    s.verlauf = verlauf; s.verlaufAlt = this.json("verlauf_alt", null); s.fehler = this.json("fehler", []); s.kontoMeld = this.json("konto_meld", []).filter(x => x && now - x.t < 14 * 864e5); s.kontoOk = this.json("konto_ok", {}); s.nach = { ...this.json("nach_sum", {}), log: this.json("nach_log", []) }; s.erinnerungen = this.sql.exec("SELECT COUNT(*) AS n FROM erinnerung").one().n; s.laeufe = { nacht: this.json("lauf_nacht", null), tag: this.json("lauf_tag", null) };
    s.proben = this.proben().length; s.tests = { heute: +z.tests || 0, max: TEST_MAX };
    s.extra = t.extra || null;
    /* Secrets, die keiner KI gehören (nur die ersten 3 Buchstaben): hilft, wenn ein Name falsch geschrieben ist */
    const bek = new Set(["PW_GEHEIM", "ANTHROPIC_API_KEY", "GEMINI_GUTHABEN", ...KI_LISTE.map(k => geheimName(this.env, k) || k.secret)]);
    const ALT = /^(GITHUB_MODELS_|MISTRAL_API_)|SIL+ICON|POL+I?NA/i, sec = Object.keys(this.env || {}).filter(n => typeof this.env[n] === "string" && !bek.has(n));
    s.fremd = sec.filter(n => !ALT.test(n)).map(n => n.slice(0, 3)).slice(0, 10); s.alt = sec.filter(n => ALT.test(n)).slice(0, 10);
    s.rechnung = kiRechnung(s, now);
    return s;
  }
}
/* Systemübersicht: woher Fotos und Steckbrief-Angaben kommen und welches KI-Modell was macht */
const Q_NAME = h => /wikimedia/.test(h) ? "Wikimedia Commons" : /plantnet/.test(h) ? "Pl@ntNet" : /inaturalist/.test(h) ? "iNaturalist" : /openverse/.test(h) ? "Openverse" : /staticflickr/.test(h) ? "Flickr (über Openverse)" : /gbif/.test(h) ? "GBIF" : h;
const kurzModell = m => String(m || "–").replace(/^@cf\/[^/]+\//, "");
const MODELL_NAME = [[/gpt-oss-120b/i, "GPT-OSS 120B"], [/llama-3\.3-70b/i, "Llama 3.3 70B"], [/llama-4-scout/i, "Llama 4 Scout"], [/llama-3\.2-11b-vision/i, "Llama 3.2 Vision"],
  [/qwen3\.8-27b/i, "Qwen 3.8 27B"], [/clef/i, "Clef"], [/mistral-small/i, "Mistral Small"], [/glm-4\.6v-flash/i, "GLM-4.6V Flash"], [/glm-4\.7-flash/i, "GLM-4.7 Flash"], [/command-a-vision/i, "Command A Vision"], [/moondream/i, "Moondream"], [/gemini-2\.5-flash-lite/i, "Gemini 2.5 Flash-Lite"], [/deepseek-v4\.1-flash/i, "DeepSeek V4.1 Flash"]];
/* Steckbrief jeder KI, Technik hinter der Seite und Begriffe: zum Nachschauen, wie alles funktioniert */
function mehrSystem(s, nf, e, mod, nurKis) {
  s = s || {};
  const R = Array.isArray(s.rechnung) ? s.rechnung : [], KS = Array.isArray(s.kis) ? s.kis : [], X = s.extra || {}, H = s.heute || {};
  const z = x => Number.isFinite(+x) ? Math.max(0, Math.floor(+x)) : 0;
  const zeile = (k, v) => v === "" || v == null ? "" : `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  const cfR = R.find(r => r && r.id === "cf") || {};
  const cf = `<li class="sb"><div class="sb-k"><i class="k-cf" aria-hidden="true"></i><b>Cloudflare Workers AI</b><span class="sb-r">zuerst</span></div><dl>
${zeile("Fotos", "Jury: " + ["@cf/cloudflare/clef", "@cf/meta/llama-4-scout-17b-16e-instruct", "@cf/qwen/qwen3.8-27b"].map(mod).join(", "))}${zeile("Texte", FREE_MODELS.map(mod).join(" → "))}
${zeile("Gratis", `${nf(cfR.limit || 10000)} Neuronen pro Tag`)}${zeile("Pro Foto", cfR.proFoto ? `ca. ${nf(cfR.proFoto)} Neuronen` : "")}${zeile("Schlüssel", "keiner nötig, läuft direkt bei Cloudflare")}
${zeile("Heute", `${nf(H.cf)} ${z(H.cf) === 1 ? "Foto" : "Fotos"} geprüft`)}${zeile("Status", e(cfR.status || ""))}</dl></li>`;
  const gemeldet = k => parseFloat(((KS.find(x => x && x.id === k.id) || {}).hdr || {})["x-ratelimit-limit-requests"]) || 0;
  const grenze = k => k.tag ? [k.tag.anfragen && `${nf(gemeldet(k) || k.tag.anfragen)} Anfragen`, k.tag.tokens && `${nf(k.tag.tokens)} Tokens`].filter(Boolean).join(" und ") + " pro Tag"
    : k.monat ? [k.monat.anfragen && `${nf(k.monat.anfragen)} Anfragen`, k.monat.tokens && `${nf(k.monat.tokens)} Tokens`].filter(Boolean).join(" und ") + " pro Monat"
    : k.proMinute ? `${nf(k.proMinute)} Anfragen pro Minute` : k.bezahlt ? `${nf((KS.find(x => x && x.id === k.id) || {}).guthaben || k.bezahlt.guthaben)} $ Guthaben, höchstens ${nf(k.tagMax)} pro Tag` : "";
  const ki = KI_LISTE.map((k, i) => { const r = R.find(x => x && x.id === k.id) || {}, st = KS.find(x => x && x.id === k.id) || {};
    return `<li class="sb"><div class="sb-k"><i class="${KI_FARBE(k.id)}" aria-hidden="true"></i><b>${e(k.name)}</b><span class="sb-r">${k.eingestellt ? "eingestellt" : k.allein ? "bezahlt, zuletzt" : "im Team"}</span></div><dl>
${zeile("Fotos", mod(k.bild))}${zeile("Texte", mod(k.text))}${zeile("Gratis", e(k.limits || ""))}${zeile("Gerechnet mit", grenze(k))}
${zeile("Pro Foto", k.tokFoto ? `ca. ${nf(k.tokFoto)} Tokens` : "")}${zeile("Gleichzeitig", k.gleich ? `${nf(k.gleich)} ${k.gleich === 1 ? "Anfrage" : "Anfragen"}` : "")}
${zeile("Schlüssel", k.secret ? (st.schluessel ? "eingetragen" : "fehlt noch") : "keiner nötig")}${zeile("Bisher", `${nf(st.n)} Anfragen, ${nf(st.tok)} Tokens`)}${zeile("Status", e(r.status || ""))}</dl>
${k.link ? `<a class="sb-l" href="${e(k.link)}">${e(k.link.replace(/^https:\/\//, "").split("/")[0])}</a>` : ""}</li>`; }).join("");
  const tech = [
    ["Lernseite", "eine einzige Seite, die auch ohne Internet geht (Service Worker); fertige Steckbriefe für weitere Pflanzen lädt sie erst, wenn man sie braucht"],
    ["Server", "Cloudflare Worker, Gratis-Plan: 100'000 Aufrufe pro Tag und 10 Millisekunden Rechenzeit pro Aufruf"],
    ["Foto-Gedächtnis", "ein Durable Object mit eigener SQLite-Datenbank, eines für Josuas und Nurias Seite zusammen"],
    ["Tabelle «foto»", `${nf(z(s.fotos) + z(s.unklar))} gespeicherte Urteile`],
    ["Tabelle «offen»", `${nf(s.offen)} wartende Fotos (Platz für höchstens 3000)`],
    ["Tabelle «pflanze»", `${nf(X.pfl && X.pfl.n)} nachgeschlagene Pflanzen`],
    ["Tabelle «wahl»", `${nf(X.wahl && X.wahl.n)} Karteikarten-Noten`],
    ["Zeitplan", "Cron-Aufträge von Cloudflare starten Tag- und Nachtschicht von selbst"],
    ["Diese Seite", `zählt höchstens jede Minute und 50-mal pro Tag neu (heute ${nf(H.stand)}-mal), live nachgeladen jede Minute`],
    ["Code", "liegt auf GitHub. Jede Änderung ist nach 1 bis 2 Minuten live"]];
  const begriffe = [
    ["Token", "ein Stück Text, etwa ein halbes bis ganzes Wort. Ein Foto zählt bei den KIs wie über tausend Tokens."],
    ["Neuronen", "die Recheneinheit von Cloudflare. Je grösser das Modell, desto mehr Neuronen braucht eine Antwort."],
    ["Modell", "das eigentliche KI-Programm, zum Beispiel Llama oder Qwen. Ein Anbieter hat oft viele Modelle."],
    ["Jury", "mehrere KIs schauen dasselbe Foto an. Das Urteil gilt erst, wenn sie sich einig sind."],
    ["Gedächtnis", "jedes Urteil wird gespeichert. Dasselbe Foto braucht dann keine KI mehr."],
    ["Warteschlange", "Fotos, die noch geprüft werden müssen, weil gerade keine KI frei ist."],
    ["Kontingent", "wie viel eine KI pro Tag, Minute oder Monat gratis machen darf."],
    ["Tagschicht", "schlägt alle 15 Minuten eine Pflanze nach und sammelt Fotos, ganz ohne KI."],
    ["Tagesprüfung", "prüft tagsüber jede Minute bis zu 8 wartende Fotos gleichzeitig, verteilt auf alle freien KIs."],
    ["Nachtschicht", "prüft am späten Abend die gesammelten Fotos aus der Warteschlange."],
    ["Secret", "ein geheimer Schlüssel in Cloudflare. Nur der Worker kann ihn lesen, nie der Browser."],
    ["UTC", "die Weltzeit. In der Schweiz ist es im Winter 1 Stunde und im Sommer 2 Stunden später."]];
  const liste = L => L.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
  if (nurKis) return `<h2>Steckbrief jeder KI</h2><p class="h2-unter">Welches Modell, wie viel gratis und was schon gebraucht wurde.</p><ul class="steckb">${cf}${ki}</ul>`;
  return `<h3 class="sys-h">Technik hinter der Seite</h3><dl class="herkunft">${liste(tech)}</dl>
<h3 class="sys-h">Begriffe kurz erklärt</h3><dl class="herkunft">${liste(begriffe)}</dl>`;
}
const sysMod = m => { const id = kurzModell(m), t = (MODELL_NAME.find(([r]) => r.test(id)) || [0, id])[1]; return `<span class="mod" title="${esc(id)}">${esc(t)}</span>`; };
const kiSteckbriefe = (s, nf) => mehrSystem(s, nf, esc, sysMod, true);
function systemSeite(s, nf) {
  const e = esc, mod = sysMod;
  return `<h2>Der Weg eines Fotos</h2>
<ol class="fluss" aria-label="Weg eines Fotos">
<li><b>Suchen</b><span>Dein Browser holt freie Fotos mit Lizenz: Pl@ntNet, Wikimedia Commons, Wikipedia, iNaturalist, Openverse.</span></li>
<li><b>Prüfen</b><span>Die KIs schauen jedes Foto an: ganze Pflanze, Blatt, Blüte – oder raus. Keine entscheidet allein.</span></li>
<li><b>Merken</b><span>Das Urteil wird gespeichert und gilt für Josuas und Nurias Seite. Später schauen die Gratis-KIs jedes Foto wieder an, etwa einmal im Monat, und korrigieren Fehler.</span></li>
<li><b>Lernen</b><span>Nur brauchbare Fotos erscheinen im Steckbrief und bei «Foto → Namen». Fehlt eines, kannst du ein eigenes hinzufügen.</span></li>
</ol>
<p class="klein">Aussortiert werden Fotos, die nicht klar eine ganze Pflanze, ein Blatt oder eine Blüte zeigen, zum Beispiel Herbarbögen, Zeichnungen oder unscharfe Bilder.</p>
<h3 class="sys-h">Woher die Steckbrief-Angaben kommen</h3>
<dl class="herkunft">
<div><dt>Grunddaten</dt><dd><span class="tag">deine Pflanzenliste</span>Name, deutscher Name, Familie, Blütezeit und alles, was du selbst eingetragen hast.</dd></div>
<div><dt>Name und Familie</dt><dd><span class="tag">GBIF</span>Die weltweite Pflanzen-Datenbank prüft, ob es den Namen gibt, und liefert Familie und heute gültigen Namen. Unbekannter Name: Die KI erfindet nichts.</dd></div>
<div><dt>Fehlende Angaben</dt><dd><span class="tag">KI</span>«Angaben ergänzen» und «Stimmt etwas nicht?»: zuerst Cloudflare, sonst die erste freie andere KI.</dd></div>
<div><dt>Fotos</dt><dd><span class="tag">Internet + KI</span>wie oben. Eigene Fotos im Konto sehen nur du und wer deinen Code hat.</dd></div>
</dl>
${mehrSystem(s, nf, e, mod)}`;
}
/* KI-Übersicht für den Browser: dieselben Zahlen wie das JSON, im Look der Lernseite, ohne Skript.
   Oben die eine grosse Zahl (wie viele Fotos heute noch gehen), darunter ein Streifen mit dem Anteil jeder KI,
   dann jede KI als Zeile, was im Hintergrund läuft, Verlauf, die Anzuchtplatte (ein Topf pro Pflanze), Selber testen, Schlüssel-Anleitung. */
const STAND_CSS = `.aufr-w{overflow-x:auto}.aufr{border-collapse:collapse;width:100%;margin:6px 0 18px;font-variant-numeric:tabular-nums}.aufr th,.aufr td{padding:8px 10px;border-bottom:1px solid var(--line);text-align:right;vertical-align:top}.aufr th:first-child{text-align:left}.aufr thead th{font-weight:600;color:var(--mute);font-size:.88rem;white-space:nowrap}.aufr tbody th{font-weight:600}.aufr td{font-size:1.15rem}.aufr small{display:block;font-size:.78rem;color:var(--mute)}
:root{--bg:#edf2ee;--paper:#f7faf7;--ink:#15271e;--mute:#4f5f57;--line:#cfd9d2;--accent:#2a6849;--part:#7a5a00;--warn:#9d3f1b;--schale:#1f2a24;--erde:#5b4636;--spross:#93d9ad;
--k-cf:#257de0;--k-groq:#f47230;--k-zai:#00b894;--k-cohere:#f2a600;--k-moondream:#ee7fac;--k-cheapllm:#008a17;--k-gemini:#6a4ce2;--k-ohne:#a3b0a8;--p-josua:#6a4ce2;--p-nuria:#f47230;--leer:#dfe7e1;
--display:"Newsreader",Georgia,"Times New Roman",serif;--body:"Figtree",system-ui,-apple-system,"Segoe UI",sans-serif}
@media (prefers-color-scheme:dark){:root{--bg:#111b15;--paper:#16231b;--ink:#e5eee7;--mute:#9db0a4;--line:#2b3f33;--accent:#7ccfa2;--part:#e9c46a;--warn:#f1a47f;
--k-cf:#338ced;--k-groq:#e76624;--k-zai:#00a888;--k-cohere:#d28e05;--k-moondream:#e24d8b;--k-cheapllm:#0aac23;--k-gemini:#9887ef;--k-ohne:#5f7066;--p-josua:#9887ef;--p-nuria:#e76624;--leer:#22342a}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:400 1rem/1.55 var(--body)}
main{max-width:44rem;margin:0 auto;padding:20px max(16px,env(safe-area-inset-right)) 64px max(16px,env(safe-area-inset-left))}
a{color:var(--accent);text-underline-offset:3px}
a:focus-visible,button:focus-visible,select:focus-visible,summary:focus-visible,input:focus-visible+span{outline:3px solid var(--accent);outline-offset:3px;border-radius:3px}
.weg{display:inline-block;padding:10px 0}
h1{font:500 2.5rem/1.05 var(--display);margin:14px 0 10px;letter-spacing:-.01em}
.intro{color:var(--mute);margin:0 0 30px;max-width:36rem}
.held{margin:0;font:500 2.1rem/1.12 var(--display);text-wrap:balance}
.held strong{font-weight:500;font-variant-numeric:lining-nums tabular-nums;white-space:nowrap}
.held-unter{margin:10px 0 0;font-size:1.05rem;color:var(--mute)}.held-unter b{color:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}
.streifen{display:flex;height:22px;margin:22px 0 10px;border-radius:6px;overflow:hidden;background:var(--leer);gap:2px}
.streifen span{display:block;min-width:4px}
.anteile{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:4px 18px;font-size:.92rem;color:var(--mute)}.anteile .aus{opacity:.6}
.anteile li{display:flex;align-items:center;gap:7px}.anteile i{width:12px;height:12px;border-radius:3px;flex:none}
.anteile b{color:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}
.k-cf{background:var(--k-cf)}.k-groq{background:var(--k-groq)}.k-moondream{background:var(--k-moondream)}.k-zai{background:var(--k-zai)}.k-cheapllm{background:var(--k-cheapllm)}.k-cohere{background:var(--k-cohere)}.k-gemini{background:var(--k-gemini)}.k-github{background:var(--mute)}
h2{font:500 1.45rem/1.2 var(--display);margin:48px 0 6px}
.h2-unter{color:var(--mute);margin:0 0 12px;font-size:.95rem}
.zutun{border:2px solid var(--warn);border-radius:12px;padding:4px 16px 8px;margin:18px 0 26px}.zutun h2{margin:12px 0 4px}.zutun ul{margin:0;padding-left:1.1rem}.zutun li{margin:6px 0}
.sys-h{font:600 1rem/1.3 var(--body);margin:22px 0 6px}
.fluss{list-style:none;margin:6px 0 8px;padding:0;display:grid;gap:10px;grid-template-columns:1fr}.fluss li{position:relative;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--paper,transparent)}
.fluss b{display:block;font-family:var(--display);font-weight:500;font-size:1.1rem}.fluss span{color:var(--mute);font-size:.92rem}
@media (min-width:700px){.fluss{grid-template-columns:repeat(4,1fr)}.fluss li:not(:last-child)::after{content:"";position:absolute;right:-9px;top:50%;width:8px;height:8px;border-top:2px solid var(--accent);border-right:2px solid var(--accent);transform:translateY(-50%) rotate(45deg)}}
.quellen{list-style:none;margin:8px 0 0;padding:0}.quellen li{padding:8px 0}.q-kopf{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:.95rem}.q-kopf span{color:var(--mute)}.q-kopf strong{color:var(--ink)}
.q-balken{height:8px;border-radius:4px;background:var(--line);margin-top:6px;overflow:hidden}.q-balken i{display:block;height:100%;background:var(--accent);border-radius:4px}
.herkunft{margin:0}.herkunft div{display:grid;grid-template-columns:1fr;gap:2px;padding:10px 0;border-bottom:1px solid var(--line)}.herkunft dt{font-weight:600}.herkunft dd{margin:0;color:var(--mute);font-size:.93rem}
@media (min-width:560px){.herkunft div{grid-template-columns:11rem 1fr;gap:14px}}
.tag{display:inline-block;margin-right:8px;padding:1px 8px;border-radius:999px;background:var(--accent);color:var(--bg);font-size:.78rem;font-weight:600;vertical-align:1px}
.modelle{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:10px;grid-template-columns:1fr}@media (min-width:560px){.modelle{grid-template-columns:1fr 1fr}}
.modelle li{border:1px solid var(--line);border-radius:12px;padding:12px 14px}.m-kopf{display:flex;align-items:baseline;gap:8px;margin-bottom:6px}.m-kopf small{color:var(--mute)}
.modelle dl{margin:0}.modelle dl div{display:grid;grid-template-columns:3.6rem 1fr;gap:8px;padding:2px 0}.modelle dt{color:var(--mute);font-size:.88rem}.modelle dd{margin:0;font-size:.93rem}.mod{border-bottom:1px dotted var(--mute);cursor:help}.sys-tab{overflow-x:auto}.sys{width:100%;border-collapse:collapse;font-size:.92rem}
.sys th,.sys td{text-align:left;padding:7px 10px 7px 0;border-bottom:1px solid var(--line);vertical-align:top}.sys thead th{color:var(--mute);font-weight:600}
.sys td:not(:first-child){font-variant-numeric:tabular-nums}.sys-l{margin:0;padding-left:1.1rem}.sys-l li{margin:6px 0}
.zus{list-style:none;margin:0;padding:0;counter-reset:z}.zus li{counter-increment:z;display:grid;grid-template-columns:2.2rem 1fr auto;gap:2px 12px;padding:12px 0;border-top:1px solid var(--line)}
.zus li::before{content:counter(z);grid-row:1/3;width:1.8rem;height:1.8rem;border-radius:50%;display:grid;place-items:center;background:var(--accent);color:var(--bg);font-weight:600;font-size:.9rem}
.zus b{grid-column:2}.zus span{grid-column:2;color:var(--mute);font-size:.93rem}.zus em{grid-column:3;grid-row:1/3;align-self:center;font:500 1.6rem/1 var(--display);font-style:normal;font-variant-numeric:tabular-nums}
.kis{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}
.ki{padding:16px 0 18px;border-bottom:1px solid var(--line);display:grid;grid-template-columns:1fr auto;gap:4px 16px;align-items:baseline}
.ki h3{margin:0;font:600 1.08rem/1.3 var(--body);display:flex;flex-wrap:wrap;align-items:center;gap:0 9px}.ki h3 .rolle{flex-basis:100%}
.ki h3 i{width:12px;height:12px;border-radius:3px;flex:none}
.rolle{font-weight:400;color:var(--mute);font-size:.9rem}
.status{grid-column:1;display:flex;align-items:center;gap:7px;font-size:.95rem}
.status::before{content:"";width:9px;height:9px;border-radius:50%;flex:none}
.s-an::before{background:var(--accent)}.s-pause::before{background:var(--part)}.s-aus::before{background:var(--warn)}.s-leer::before,.s-weg::before{box-shadow:inset 0 0 0 2px var(--mute)}
.s-weg{color:var(--mute)}
.reicht{grid-column:2;grid-row:1/3;text-align:right;align-self:center}
.reicht b{display:block;font:500 1.7rem/1 var(--display);font-variant-numeric:lining-nums tabular-nums;white-space:nowrap}
.reicht small{display:block;color:var(--mute);font-size:.82rem;margin-top:3px}
.mess{grid-column:1/-1;margin-top:10px}
.balken{height:8px;border-radius:4px;background:var(--leer);overflow:hidden}.balken span{display:block;height:100%;background:var(--ink);opacity:.72}
.zahlen{grid-column:1/-1;margin:8px 0 0;color:var(--mute);font-size:.9rem;font-variant-numeric:tabular-nums}
.zahlen b{color:var(--ink);font-weight:600}
dl{margin:0}
.werte div{display:flex;align-items:baseline;gap:10px;padding:7px 0;border-bottom:1px solid var(--line)}
.werte dt{flex:1;min-width:0}.werte dt small{display:block;color:var(--mute);font-size:.86rem}
.werte dd{margin:0;font-weight:600;font-variant-numeric:tabular-nums;text-align:right;max-width:60%}
.werte dd small{display:block;font-weight:400;color:var(--mute);font-size:.86rem}
.fehler{list-style:none;margin:0;padding:0}.fehler li{padding:7px 0;border-bottom:1px solid var(--line);display:grid;grid-template-columns:4.2rem 1fr;gap:10px;font-size:.95rem}
.fehler time{font-variant-numeric:tabular-nums;color:var(--mute)}.ruhig{color:var(--mute);margin:6px 0 0}
.warn{margin:6px 0 0;font-weight:600;color:var(--ink);border-left:4px solid #c26a00;padding-left:10px}
.satz{font:500 1.35rem/1.25 var(--display);margin:0;text-wrap:balance}.unter{color:var(--mute);margin:6px 0 0}
.schale{display:grid;grid-template-columns:repeat(24,1fr);gap:2px;margin-top:14px;padding:8px;background:var(--schale);border-radius:10px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.07)}
.schale i,.legende i{aspect-ratio:1;border-radius:2px;background:var(--erde)}
.schale b{aspect-ratio:1;border-radius:2px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.09)}.schale .d{display:none}
.schale .w,.legende .w{background:radial-gradient(circle,var(--spross) 0 24%,transparent 29%),var(--erde)}
.schale .f,.legende .f{background:radial-gradient(circle,var(--spross) 0 55%,transparent 60%),var(--erde)}
.legende{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px 20px;font-size:.92rem}
.legende li{display:flex;align-items:center;gap:8px}.legende i{display:block;width:18px;border-radius:4px;box-shadow:0 0 0 2px var(--schale)}
.test{background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:18px;margin-top:10px}
.test fieldset{border:0;margin:0 0 14px;padding:0}.test legend{font-weight:600;margin-bottom:6px;padding:0}
.test label.z{display:block;font-weight:600;margin-bottom:6px}
select,button{font:inherit;color:inherit}
select{width:100%;max-width:22rem;min-height:44px;padding:8px 10px;border:1px solid var(--mute);border-radius:8px;background:var(--bg)}
.wahl{display:flex;flex-wrap:wrap;gap:8px}
.wahl label{position:relative;display:inline-flex}
.wahl input{position:absolute;opacity:0;inset:0;margin:0}
.wahl span{display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;border:1px solid var(--mute);border-radius:999px;cursor:pointer}
.wahl input:checked+span{background:var(--accent);border-color:var(--accent);color:var(--bg);font-weight:600}
button{min-height:44px;padding:10px 20px;border:0;border-radius:999px;background:var(--accent);color:var(--bg);font-weight:600;cursor:pointer}
.ergebnis{margin:16px 0 0;padding:14px 16px;border-radius:10px;border-left:4px solid var(--accent);background:var(--bg)}
.ergebnis.nein{border-left-color:var(--warn)}.ergebnis p{margin:0}.ergebnis p+p{margin-top:4px;color:var(--mute);font-size:.92rem}
.klein{color:var(--mute);font-size:.92rem;margin:10px 0 0}
details{border-bottom:1px solid var(--line)}details:first-of-type{border-top:1px solid var(--line)}
summary{cursor:pointer;padding:12px 0;font-weight:600;list-style-position:outside;margin-left:1.1rem}
summary small{font-weight:400;color:var(--mute);margin-left:6px}
details ol{margin:0 0 14px;padding-left:1.4rem}details li{margin:4px 0}
code{font:600 .92em/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:var(--paper);border:1px solid var(--line);border-radius:5px;padding:2px 5px;word-break:break-all}
.plan{list-style:none;margin:0;padding:0}.plan li{display:grid;grid-template-columns:7.2rem 1fr;gap:2px 14px;padding:6px 0}
.zeit{font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.jetzt{grid-column:2;display:flex;align-items:center;gap:6px;color:var(--accent);font-weight:600;font-size:.9rem}
.jetzt::before{content:"";width:8px;height:8px;border-radius:50%;background:currentColor}
.stand{margin:48px 0 0;color:var(--mute);font-size:.92rem}.stand a{white-space:nowrap}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (min-width:600px){h1{font-size:3rem}.held{font-size:2.7rem}.schale{grid-template-columns:repeat(36,1fr);gap:3px;padding:10px}.schale .m{display:none}.schale .d{display:block}
.test{padding:22px 24px}}
.dash{width:min(76rem,calc(100vw - 40px));margin:6px 0 44px calc(50% - min(38rem,calc(50vw - 20px)))}
.dash-kopf{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;margin-bottom:14px}.dash h2{margin:0}
.live-z{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin:0;color:var(--mute);font-size:.9rem}
.puls{width:10px;height:10px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 0 color-mix(in srgb,var(--accent) 60%,transparent)}
@media (prefers-reduced-motion:no-preference){.puls{animation:puls 2s ease-out infinite}@keyframes puls{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--accent) 55%,transparent)}80%,100%{box-shadow:0 0 0 9px transparent}}}
.live-aus .puls,.live-fehler .puls{animation:none;background:var(--mute)}.live-fehler .live-n{color:var(--warn)}
.live-n:empty{display:none}.live-alt{font-size:.85rem}
.live-knopf{min-height:34px;padding:5px 14px;font-size:.86rem;background:transparent;color:var(--ink);border:1px solid var(--line)}.live-knopf:hover{border-color:var(--accent)}
.kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:14px}
.kpi{position:relative;display:flex;flex-direction:column;gap:2px;padding:14px 14px 13px;border:1px solid var(--line);border-radius:16px;background:var(--paper);min-width:0}
.kpi-l{font-size:.8rem;font-weight:600;color:var(--mute)}.kpi:has(.ring) .kpi-l{padding-right:44px}
.kpi-w{font:500 1.95rem/1.1 var(--display);font-variant-numeric:lining-nums tabular-nums;letter-spacing:-.01em;margin-top:2px}
.kpi-u{font-size:.82rem;color:var(--mute);line-height:1.35}
.kpi.warn .kpi-w{color:var(--warn)}
.kpi-b{display:block;height:5px;margin-top:8px;border-radius:3px;background:var(--leer);overflow:hidden}.kpi-b i{display:block;height:100%;background:var(--accent);border-radius:3px}
.kpi .ring{position:absolute;top:12px;right:12px;width:38px;height:38px;transform:rotate(-90deg)}
.ring circle{fill:none;stroke-width:4.5}.ring-g{stroke:var(--leer)}.ring-v{stroke:var(--accent);stroke-linecap:round}
.kpi.neu{border-color:var(--accent)}
@media (prefers-reduced-motion:no-preference){.kpi.neu{animation:neu 2.6s ease-out}@keyframes neu{0%{background:color-mix(in srgb,var(--accent) 22%,var(--paper))}100%{background:var(--paper)}}}
.karten{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,19rem),1fr));gap:12px}
.karte{border:1px solid var(--line);border-radius:18px;background:var(--paper);padding:16px 16px 14px;min-width:0}.karte.breit{grid-column:1/-1}
.verlauf-teil .karten+.karten{margin-top:12px}
.karte h3{margin:0;font:600 1.02rem/1.3 var(--body)}.k-u{margin:2px 0 12px;color:var(--mute);font-size:.86rem}
.chart{display:block;width:100%;height:auto;margin:4px 0 8px;overflow:visible}
.chart .gl{stroke:var(--line);stroke-width:1}.chart .ax{fill:var(--mute);font:500 10px var(--body);font-variant-numeric:tabular-nums}.chart .ax-h{fill:var(--ink);font-weight:600}.chart .wz{fill:var(--ink);font-size:9px}
.chart .hov{fill:transparent}.chart .tg:hover .hov{fill:var(--leer)}.chart .heute .hov{fill:color-mix(in srgb,var(--accent) 7%,transparent)}
.chart .hitl{fill:none;stroke:var(--ink);stroke-width:1.5;stroke-dasharray:4 3;opacity:.65}.chart .hitp{fill:var(--paper);stroke:var(--ink);stroke-width:1.5}
.chart .k-cf{fill:var(--k-cf)}.chart .k-groq{fill:var(--k-groq)}.chart .k-moondream{fill:var(--k-moondream)}.chart .k-zai{fill:var(--k-zai)}.chart .k-cheapllm{fill:var(--k-cheapllm)}.chart .k-cohere{fill:var(--k-cohere)}.chart .k-gemini{fill:var(--k-gemini)}.chart .k-github{fill:var(--mute)}
.f-gut{background:var(--accent)}.f-weg{background:var(--k-ohne)}.chart .f-gut{fill:var(--accent)}.chart .f-weg{fill:var(--k-ohne)}.p-josua{background:var(--p-josua)}.p-nuria{background:var(--p-nuria)}.chart .p-josua{fill:var(--p-josua)}.chart .p-nuria{fill:var(--p-nuria)}
.v-schmal{display:none}@media (max-width:640px){.v-breit{display:none}.v-schmal{display:block}}.verlauf-teil .chart .ax{font-size:11px}
.sprung{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 22px}.sprung a{display:inline-flex;align-items:center;min-height:36px;padding:4px 11px;border-radius:6px;background:var(--paper);color:var(--ink);text-decoration:none;font-size:.9rem;border:1px solid var(--line)}
.sprung a:hover{border-color:var(--mute)}.sprung a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
html{scroll-behavior:smooth}@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}[id]{scroll-margin-top:12px}
@media (max-width:420px){.verlauf-teil .zeitwahl a{padding:6px 9px;font-size:.95rem}}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}.aufr-w:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.chart .tg{outline:none}.chart .tg:focus-visible .hov{fill:var(--leer);stroke:var(--ink);stroke-width:1.5}
.chart .linie{fill:none;stroke:var(--accent);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}.chart .flaeche{fill:var(--accent);opacity:.1}.chart .punkt{fill:var(--accent);stroke:var(--paper);stroke-width:2}
.chart .faden{stroke:var(--mute);stroke-width:1;opacity:0}.chart .tg:hover .faden,.chart .tg:focus-visible .faden{opacity:.8}
.verlauf-teil{margin:6px 0 8px}.verlauf-teil>.dash-kopf{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px}
.klapp{margin:12px 0 0;border:0!important;background:var(--paper);border-radius:8px}.klapp>summary{min-height:56px;padding:10px 16px;margin:0;display:flex;align-items:center;gap:12px;list-style:none;font-size:1.1rem}.klapp>summary::-webkit-details-marker{display:none}
.klapp>summary::before{content:"";flex:none;width:8px;height:8px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(-45deg);transition:transform .15s}.klapp[open]>summary::before{transform:rotate(45deg)}
.klapp>summary small{display:block;margin:0;font-size:.86rem}.klapp>.karten{padding:0 0 12px}.klapp .karte{background:none}.klapp .karte .ki,.klapp .karte .sb,.klapp .fluss li{background:var(--bg)}
@media (prefers-reduced-motion:reduce){.klapp>summary::before{transition:none}}
#pflanzen .det{margin-top:14px}
.zeitwahl{display:flex;flex-wrap:wrap;gap:6px}.zeitwahl a{display:inline-flex;align-items:center;min-height:40px;padding:6px 12px;border-radius:6px;border:1px solid var(--line);color:var(--ink);text-decoration:none;font-weight:500;background:var(--paper)}
.zeitwahl a:hover{border-color:var(--mute)}.zeitwahl a[aria-current]{background:var(--ink);color:var(--paper);border-color:var(--ink);font-weight:600}
.zeitwahl a:focus-visible,.tabelle summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.tabelle{margin:16px 0 0}.tabelle summary{cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center}
.tabelle .aufr td,.tabelle .aufr tbody th{font-size:.95rem;white-space:nowrap}.tabelle .aufr th small{display:block;font-weight:400;color:var(--mute);font-size:.75rem}.tabelle tr.heute th{color:var(--accent)}
.leg-hit{background:none!important;border:2px dashed var(--ink);opacity:.7}
.kont{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));gap:14px 28px}
.kk,.kz{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 10px}
.kn{display:flex;align-items:center;gap:8px;font-weight:600}.kn i{width:11px;height:11px;border-radius:3px;flex:none}.kk .status{font-size:.84rem;color:var(--mute)}
.kbar{height:10px;margin:6px 0 4px;border-radius:5px;background:var(--leer);overflow:hidden}.kbar i{display:block;height:100%;border-radius:5px}
.kz{font-size:.8rem;color:var(--mute);font-variant-numeric:tabular-nums}.kz b{color:var(--ink);font-weight:600}
.donut-w{display:flex;flex-wrap:wrap;align-items:center;gap:16px 22px}
.donut{width:150px;height:150px;flex:none}.donut circle{fill:none;stroke-width:6}.donut .ring-g{stroke:var(--leer)}
.donut .d-gut{stroke:var(--accent)}.donut .d-weg{stroke:var(--warn)}.donut .d-wart{stroke:var(--part)}
.donut .d-z{fill:var(--ink);font:500 7px var(--display)}.donut .d-t{fill:var(--mute);font:500 3.4px var(--body)}
.dliste{list-style:none;margin:0;padding:0;display:grid;gap:8px;flex:1;min-width:10rem}
.dliste li{display:grid;grid-template-columns:12px 1fr auto auto;gap:8px;align-items:baseline;font-size:.92rem}
.dliste i{width:12px;height:12px;border-radius:3px;align-self:center}.dliste i.d-gut{background:var(--accent)}.dliste i.d-weg{background:var(--warn)}.dliste i.d-wart{background:var(--part)}
.dliste b{font-variant-numeric:tabular-nums}.dliste small{color:var(--mute);font-variant-numeric:tabular-nums;min-width:3ch;text-align:right}
.qbars{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.qb{position:relative;height:10px;margin-top:5px;border-radius:5px;background:var(--leer);overflow:hidden}.qb i{position:absolute;left:0;top:0;bottom:0;border-radius:5px}
.qb .alle{background:color-mix(in srgb,var(--accent) 32%,transparent)}.qb .gut{background:var(--accent)}
.det{display:grid;grid-template-columns:1fr 1fr;gap:0 18px}.det div{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--line);font-size:.9rem}
.det dt{color:var(--mute)}.det dd{margin:0;font-weight:600;font-variant-numeric:tabular-nums}
@media (max-width:520px){.det{grid-template-columns:1fr}}
.steckb{list-style:none;margin:8px 0 6px;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,19rem),1fr));gap:12px}
.sb{border:1px solid var(--line);border-radius:16px;background:var(--paper);padding:14px 16px}.sb-k{display:flex;align-items:center;gap:8px;margin-bottom:10px}.sb-k i{width:12px;height:12px;border-radius:3px;flex:none}.sb-k b{font-size:1.02rem}
.sb-r{margin-left:auto;font-size:.74rem;font-weight:600;color:var(--mute);border:1px solid var(--line);border-radius:999px;padding:2px 9px;white-space:nowrap}
.sb dl{margin:0;display:grid;gap:6px}.sb dl div{display:grid;grid-template-columns:6.6rem 1fr;gap:8px;font-size:.86rem;line-height:1.4}.sb dt{color:var(--mute)}.sb dd{margin:0}.sb-l{display:inline-block;margin-top:10px;font-size:.84rem}
.unten{width:min(76rem,calc(100vw - 40px));margin:30px 0 30px calc(50% - min(38rem,calc(50vw - 20px)))}
.karte h2{font:600 1.02rem/1.3 var(--body);margin:0;letter-spacing:0}.karte .h2-unter{margin:2px 0 12px;font-size:.86rem}.unten>.dash-kopf h2{font:500 1.45rem/1.2 var(--display)}
.k-held .held{font-size:1.85rem}.k-held .held-unter{font-size:.98rem}.k-held .streifen{margin:16px 0 8px}
.karte .zus li:first-child{border-top:0}.karte .werte div:last-child,.karte .fehler li:last-child{border-bottom:0}.karte .satz{font-size:1.2rem}
.karte .kis{border-top:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,22rem),1fr));gap:10px}
.karte .ki{border:1px solid var(--line);border-radius:14px;padding:12px 14px 14px;background:var(--bg)}
.k-sys>h2{font:500 1.45rem/1.2 var(--display)}.k-sys .sys-h{font-size:1.02rem;margin-top:26px}.karte .modelle li,.karte .fluss li,.karte .sb{background:var(--bg)}
.karte .aufr td{font-size:1.05rem}.karte .schale{margin-top:10px}
.schl details{border-top:1px solid var(--line);padding:10px 0}.schl details:first-child{border-top:0}.schl summary{cursor:pointer;font-weight:600}.schl summary small{font-weight:400;color:var(--mute);margin-left:8px}.schl ol{margin:10px 0 6px;padding-left:1.3em}.schl li{margin:4px 0}
.dash-zw{margin:2px 0 10px;font:600 .92rem/1.3 var(--body);color:var(--mute);letter-spacing:.02em}.k-fuss{margin:10px 0 0}.qb .weg{background:var(--warn)}.qb .alle{background:color-mix(in srgb,var(--accent) 32%,transparent)}
.hbar{display:flex;gap:2px;height:14px;margin:4px 0 12px;border-radius:7px;overflow:hidden;background:var(--leer)}.hbar i{display:block;min-width:3px}
.hbar .f1,.dliste i.f1{background:var(--accent)}.hbar .f2,.dliste i.f2{background:color-mix(in srgb,var(--accent) 55%,var(--paper))}.hbar .f3,.dliste i.f3{background:var(--part)}.hbar .f4,.dliste i.f4{background:var(--warn)}.hbar .f0{background:var(--leer)}
.tab td{font-size:1rem}.tab tbody th small{font-weight:400}.kpt{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:7px}
@media (max-width:600px){.kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.kpi-w{font-size:1.55rem}.kpi .ring{width:30px;height:30px}.dash{margin-bottom:30px}}
/* Ruhiger Stil: eine Schrift, kaum Rahmen und Linien, kleine Ecken, keine Pillen, keine Nummern */
:root{--display:var(--body)}
h1,h2,.held,.satz,.kpi-w,.reicht b,.zus em,.fluss b,.unten>.dash-kopf h2,.k-sys>h2{font-family:var(--body);font-weight:600;letter-spacing:0}
.kpi-w,.reicht b{font-weight:600}
.dash-zw{letter-spacing:0}
.tag{border-radius:4px;padding:1px 6px}
.wahl span,button{border-radius:6px}
.sb-r{border:0;padding:0;font-weight:400}
.kpi,.karte,.sb,.test,.modelle li,.fluss li,.karte .ki,.zutun{border-radius:8px}
.kpi,.karte,.sb,.modelle li,.fluss li,.karte .ki,.test{border-color:transparent}
.kpi.neu{border-color:var(--accent)}
.zus li{grid-template-columns:1fr auto}.zus li::before{display:none}.zus b,.zus span{grid-column:1}.zus em{grid-column:2}
.werte div,.det div,.herkunft div,.fehler li,.zus li,.kis,.ki{border-top:0;border-bottom:0}
code{border:0;font-weight:500}
.chart .hitl{opacity:1;stroke:var(--mute)}.leg-hit{opacity:1;border-color:var(--mute)}.balken span{opacity:1;background:var(--mute)}.anteile .aus{opacity:1;color:var(--mute)}
.kpi .ring,.kpi-b,.chart .hitl,.chart .hitp,li:has(>.leg-hit),.donut{display:none}.kpi:has(.ring) .kpi-l{padding-right:0}
.puls{animation:none!important;box-shadow:none}.schale,.schale b{box-shadow:none}`;
const STAND_KOPF = { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", vary: "accept", "x-content-type-options": "nosniff", "referrer-policy": "same-origin",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; script-src 'self'; connect-src 'self'" };
const KI_FARBE = id => "k-" + (/^(cf|groq|zai|cohere|moondream|cheapllm|gemini)$/.test(id) ? id : "github");
/* Anleitung zum Eintragen der Schlüssel: wo man ihn bekommt (Links), genauer Secret-Name */
const KI_ANLEITUNG = {
  groq: ["Auf console.groq.com mit E-Mail anmelden (gratis, ohne Kreditkarte).", "Links «API Keys», dann «Create API Key», Namen eingeben, Schlüssel kopieren."],
  moondream: ["Auf moondream.ai mit E-Mail anmelden («Start free», gratis, ohne Kreditkarte).", "In der Cloud-Konsole «API Keys», dann neuen Schlüssel erstellen und kopieren."],
  gemini: ["Auf aistudio.google.com mit dem Google-Konto anmelden. Unter «Billing» Prepaid-Guthaben laden (z. B. 10 $) und ein Ausgabenlimit setzen.", "Links «Get API key», dann «Create API key», Schlüssel kopieren."],
  cheapllm: ["Auf cheapllm.shop/signup mit E-Mail anmelden (gratis, ohne Kreditkarte).", "Im Dashboard einen neuen Schlüssel erstellen (beginnt mit sk-cheap-) und kopieren."],
  zai: ["Auf z.ai anmelden (gratis). Die Flash-Modelle kosten nichts.", "«API Keys», dann «Create API Key», Schlüssel kopieren."],
  cohere: ["Auf dashboard.cohere.com anmelden (gratis, ohne Kreditkarte).", "«API Keys»: dort ist schon ein «Trial key», diesen kopieren."]
};
/* Zeit-Formatierer einmal bauen (spart Rechenzeit, Gratis-Grenze 10 ms) */
let ZF = null;
function zeitFormate() {
  if (ZF) return ZF;
  const f = o => { const F = new Intl.DateTimeFormat("de-CH", { timeZone: "Europe/Zurich", ...o }); return ms => F.format(ms); };
  return ZF = { uhr: f({ hour: "2-digit", minute: "2-digit" }), tag: f({ weekday: "long", day: "numeric", month: "long" }), datum: f({ day: "numeric", month: "numeric" }), datumT: f({ day: "numeric", month: "numeric", year: "numeric" }) };
}
function esc(x) { return String(x == null ? "" : x).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]); }
/* Seitenaufrufe: Josua und Nuria nebeneinander */
function aufrufeHtml(a, nf, datumT) {
  if (!a || !a.heute) return "";
  const tage = [...(a.tage || []), a.heute], summe = (k, n) => tage.slice(-n).reduce((x, t) => x + (+t[k] || 0), 0);
  const zeile = (name, k) => `<tr><th scope="row">${name}</th><td>${nf(a.heute[k])}<small>${nf(a.heute[k + "_b"])} Besucher</small></td><td>${nf(summe(k, 7))}<small>${nf(summe(k + "_b", 7))} Besucher</small></td><td>${nf(summe(k, 30))}</td><td>${nf((a.total || {})[k])}</td></tr>`;
  let seit = ""; try { seit = datumT(Date.parse(a.seit + "T12:00:00Z")); } catch (e) {}
  return `<h2>Seitenaufrufe</h2><p class="h2-unter">Wie oft die Lernseiten geöffnet wurden${seit ? ` (gezählt seit ${seit})` : ""}. Besucher: jedes Gerät einmal pro Tag. Suchmaschinen zählen nicht.</p>
<div class="aufr-w" tabindex="0" role="region" aria-label="Seitenaufrufe als Tabelle"><table class="aufr"><thead><tr><th scope="col"><span class="vh">Seite</span></th><th scope="col">Heute</th><th scope="col">7 Tage</th><th scope="col">30 Tage</th><th scope="col">Gesamt</th></tr></thead>
<tbody>${zeile("Josua", "josua")}${zeile("Nuria", "nuria")}</tbody></table></div>`;
}
/* ---- Verlauf der KI-Übersicht: Zeitraum wählbar (14 Tage, 30 Tage, 3 Monate, alles). Ab 93 Tagen eine Säule pro Woche.
   Tage, die vor dem längeren Verlauf lagen, sind aus dem Foto-Gedächtnis nachgezählt (ohne Aufteilung nach KI). ---- */
const ZEITRAUM = [["14", "14 Tage", 14], ["30", "30 Tage", 30], ["90", "3 Monate", 90], ["alle", "Alles", 0]];
const isoTag = ms => new Date(ms).toISOString().slice(0, 10);
function tageVonBis(a, b) { const r = []; for (let t = Date.parse(a + "T00:00:00Z"), e = Date.parse(b + "T00:00:00Z"); t <= e && r.length < 1500; t += 864e5) r.push(isoTag(t)); return r; }
/* obere Grenze der Achse: vier gleiche, runde Schritte (15, 25, 500 …), nie 12.5 oder 3750 */
function schoeneGrenze(mx) { for (let p10 = 1; ; p10 *= 10) for (const f of [1, 1.5, 2, 2.5, 3, 4, 5]) { const st = f * p10; if (Number.isInteger(st) && st * 4 >= mx) return st * 4; } }
const achsZahl = n => n >= 1e5 ? String(Math.round(n / 100) / 10).replace(".", ",") + "k" : Math.round(n).toLocaleString("de-CH");
const tagKurz = d => String(d).slice(8, 10).replace(/^0/, "") + "." + String(d).slice(5, 7).replace(/^0/, "") + ".";
/* Säule mit runder Oberkante (4px), unten gerade */
function saeuleOben(x, y, w, h, cls) {
  const r = Math.min(4, w / 2, h), f = v => v.toFixed(1);
  return `<path d="M${f(x)} ${f(y + h)}V${f(y + r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}H${f(x + w - r)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + r)}V${f(y + h)}Z" class="${cls}"/>`;
}
/* Gestapelte Säulen. B: [{kurz, tip, w: [Wert je Reihe], heute}], R: [{cls}] (unten zuerst). Höchste Säule mit Zahl, jede Säule mit Tooltip und Tastatur. */
function stapelSvg(B, R, aria, W = 640, HH = 230, nLab = 9) {
  const l = 44, r = 8, t = 16, b = 30, n = Math.max(1, B.length), bw = (W - l - r) / n;
  const tot = B.map(x => x.w.reduce((a, v) => a + v, 0)), oben = schoeneGrenze(Math.max(4, ...tot)), y = v => t + (HH - t - b) * (1 - v / oben);
  const breit = Math.min(24, Math.max(2, bw * .72)), schritt = Math.max(1, Math.ceil(n / nLab)), top = tot.indexOf(Math.max(...tot));
  let g = "";
  for (let i = 0; i <= 4; i++) { const v = oben * i / 4, yy = y(v).toFixed(1); g += `<line x1="${l}" x2="${W - r}" y1="${yy}" y2="${yy}" class="gl"/><text x="${l - 6}" y="${yy}" class="ax" text-anchor="end" dominant-baseline="middle">${achsZahl(v)}</text>`; }
  B.forEach((x, i) => {
    const cx = l + i * bw + bw / 2, x0 = cx - breit / 2, teile = x.w.map((v, k) => [v, k]).filter(([v]) => v > 0);
    let acc = 0, seg = "";
    teile.forEach(([v, k], j) => {
      const y1 = y(acc + v), y0 = y(acc) - (j ? 2 : 0), h = y0 - y1;   /* 2px Lücke zwischen den Teilen */
      if (h > .4) seg += j === teile.length - 1 ? saeuleOben(x0, y1, breit, h, R[k].cls) : `<rect x="${x0.toFixed(1)}" y="${y1.toFixed(1)}" width="${breit.toFixed(1)}" height="${h.toFixed(1)}" class="${R[k].cls}"/>`;
      acc += v;
    });
    const lab = (n - 1 - i) % schritt === 0 ? `<text x="${cx.toFixed(1)}" y="${HH - 10}" class="ax${x.heute ? " ax-h" : ""}" text-anchor="middle">${esc(x.kurz)}</text>` : "";
    const wert = i === top && tot[i] ? `<text x="${cx.toFixed(1)}" y="${(y(tot[i]) - 5).toFixed(1)}" class="wz" text-anchor="middle">${achsZahl(tot[i])}</text>` : "";
    g += `<g class="tg${x.heute ? " heute" : ""}" tabindex="0" role="img" aria-label="${esc(x.tip)}"><title>${esc(x.tip)}</title><rect x="${(l + i * bw).toFixed(1)}" y="${t}" width="${bw.toFixed(1)}" height="${HH - t - b}" class="hov"/>${seg}${wert}${lab}</g>`;
  });
  return `<svg viewBox="0 0 ${W} ${HH}" class="chart" role="group" aria-label="${esc(aria)}">${g}</svg>`;
}
/* Linie mit leichter Fläche: P = [{i, v, tip}] (i = Platz 0..n-1), L = Beschriftung je Platz */
function linieSvg(P, n, L, aria, W = 640, HH = 200, nLab = 8) {
  const l = 52, r = 18, t = 18, b = 30, bw = (W - l - r) / Math.max(1, n - 1);
  const oben = schoeneGrenze(Math.max(4, ...P.map(p => p.v))), x = i => l + i * bw, y = v => t + (HH - t - b) * (1 - v / oben), f = v => v.toFixed(1);
  const schritt = Math.max(1, Math.ceil(n / nLab));
  let g = "";
  for (let i = 0; i <= 4; i++) { const v = oben * i / 4, yy = f(y(v)); g += `<line x1="${l}" x2="${W - r}" y1="${yy}" y2="${yy}" class="gl"/><text x="${l - 6}" y="${yy}" class="ax" text-anchor="end" dominant-baseline="middle">${achsZahl(v)}</text>`; }
  for (let i = 0; i < n; i++) if ((n - 1 - i) % schritt === 0) g += `<text x="${f(x(i))}" y="${HH - 10}" class="ax${i === n - 1 ? " ax-h" : ""}" text-anchor="${i === n - 1 ? "end" : "middle"}">${esc(L[i])}</text>`;
  if (P.length) {
    const pts = P.map(p => `${f(x(p.i))},${f(y(p.v))}`).join(" "), e = P[P.length - 1];
    g += `<path d="M${f(x(P[0].i))} ${f(y(0))}L${pts.replace(/ /g, "L")}L${f(x(e.i))} ${f(y(0))}Z" class="flaeche"/><polyline points="${pts}" class="linie"/>`;
    g += `<circle cx="${f(x(e.i))}" cy="${f(y(e.v))}" r="4" class="punkt"/><text x="${f(x(e.i) - 8)}" y="${f(y(e.v) - 9)}" class="wz" text-anchor="end">${achsZahl(e.v)}</text>`;
    const halb = bw / 2;
    g += P.map(p => `<g class="tg" tabindex="0" role="img" aria-label="${esc(p.tip)}"><title>${esc(p.tip)}</title><rect x="${f(Math.max(l, x(p.i) - halb))}" y="${t}" width="${f(Math.max(6, Math.min(bw, W - r - Math.max(l, x(p.i) - halb))))}" height="${HH - t - b}" class="hov"/><line x1="${f(x(p.i))}" x2="${f(x(p.i))}" y1="${t}" y2="${HH - b}" class="faden"/></g>`).join("");
  }
  return `<svg viewBox="0 0 ${W} ${HH}" class="chart" role="group" aria-label="${esc(aria)}">${g}</svg>`;
}
/* Ein Diagramm in zwei Breiten (PC und Handy), damit die Schrift in beiden etwa 11px gross ist */
const zweiBreiten = (breit, schmal) => `<div class="v-breit">${breit}</div><div class="v-schmal">${schmal}</div>`;
/* Fertig geprüfte Fotos je Tag {n, b}: gezählt (fo/fb), vor dem 22.12.2026 aus dem Gedächtnis nachgezählt. Am Tag der Umstellung ergänzen sich beide: nachgezählt ist alles davor, gezählt alles danach. */
function fotosJeTag(s, heute) {
  const z = x => Number.isFinite(+x) ? Math.max(0, Math.floor(+x)) : 0, ok = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d)), M = new Map(), H = s.heute || {};
  const dazu = (d, n, b) => { const a = M.get(d) || { n: 0, b: 0 }; M.set(d, { n: a.n + n, b: a.b + Math.min(b, n) }); };
  for (const x of (s.verlaufAlt && Array.isArray(s.verlaufAlt.tage) ? s.verlaufAlt.tage : [])) if (x && ok(x.d)) dazu(String(x.d), z(x.n), z(x.b));
  for (const v of (Array.isArray(s.verlauf) ? s.verlauf : [])) if (v && ok(v.d) && v.d !== heute && v.fo != null) dazu(String(v.d), z(v.fo), z(v.fb));
  dazu(heute, z(H.fo), z(H.fb));
  return M;
}
/* Der ganze Verlauf-Teil: Zeitraum-Wahl, Zahlen im Zeitraum, Fotos pro Tag, Antworten je KI, Gedächtnis-Wachstum, Aufrufe, Tabelle */
function verlaufHtml(s, jetzt, wahl, c) {
  const { z, nf, ein, KIF, KN, H, hit, datumT } = c;
  const heute = isoTag(jetzt), WT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  const lang = d => d === heute ? "Heute" : WT[new Date(d + "T12:00:00Z").getUTCDay()] + " " + tagKurz(d);
  const VA = new Map((Array.isArray(s.verlauf) ? s.verlauf : []).filter(v => v && /^\d{4}-\d{2}-\d{2}$/.test(String(v.d))).map(v => [String(v.d), v]));
  const ALTO = s.verlaufAlt && Array.isArray(s.verlaufAlt.tage) ? s.verlaufAlt : { t: 0, tage: [] };
  const ALT = new Map(ALTO.tage.filter(x => x && /^\d{4}-\d{2}-\d{2}$/.test(String(x.d))).map(x => [String(x.d), x]));
  const AUF = s.aufrufe || {}, AUFT = new Map((Array.isArray(AUF.tage) ? AUF.tage : []).filter(x => x && x.d).map(x => [String(x.d), x]));
  if (AUF.heute) AUFT.set(heute, AUF.heute);
  const erster = [heute, ...VA.keys(), ...ALT.keys(), ...AUFT.keys()].filter(d => d <= heute).sort()[0];
  const alle = tageVonBis(erster, heute), Z = ZEITRAUM.find(x => x[0] === wahl) || ZEITRAUM[3];
  const tage = Z[2] ? alle.slice(-Z[2]) : alle;
  /* Brauchbare Fotos im Gedächtnis bis zu jedem nachgezählten Tag (Summe der Tage davor) */
  const altSum = new Map(); { let a = 0; for (const x of [...ALT.values()].sort((p, q) => p.d < q.d ? -1 : 1)) { a += z(x.b); altSum.set(x.d, a); } }
  const altBis = ALTO.t ? isoTag(z(ALTO.t)) : "";
  const FT = fotosJeTag(s, heute);
  const T = tage.map(d => {
    const au = AUFT.get(d) || {}, aj = z(au.josua), an = z(au.nuria), ft = FT.get(d) || { n: 0, b: 0 }, basis = { d, n: ft.n, b: ft.b, aj, an };
    if (d === heute) return { ...basis, heute: true, w: KIF.map(id => id === "cf" ? z(H.cf) : z(H[id])), h: hit, e: z(H.fehler), g: z(s.fotos) };
    const v = VA.get(d);
    if (v) return { ...basis, w: KIF.map(id => id === "cf" ? z(v.cf) : z(v["k_" + id])), h: z(v.h), e: z(v.e), g: z(v.g) || (altSum.has(d) && d <= altBis ? altSum.get(d) : 0) };
    return { ...basis, w: null, h: null, e: 0, g: altSum.has(d) && d <= altBis ? altSum.get(d) : 0 };
  });
  const antw = x => x.w ? x.w.reduce((p, q) => p + q, 0) : 0;
  /* Säulen: pro Tag, ab 93 Tagen pro Woche (ab Montag) */
  const woche = T.length > 92, B = [];
  for (const x of T) {
    const mo = woche ? isoTag(Date.parse(x.d + "T12:00:00Z") - ((new Date(x.d + "T12:00:00Z").getUTCDay() + 6) % 7) * 864e5) : x.d;
    let k = B[B.length - 1];
    if (!k || k.key !== mo) { k = { key: mo, n: 0, b: 0, w: KIF.map(() => 0), aj: 0, an: 0, h: 0 }; B.push(k); }
    k.n += x.n; k.b += x.b; if (x.w) x.w.forEach((v, i) => { k.w[i] += v; }); k.aj += x.aj; k.an += x.an; k.h += x.h || 0; if (x.heute) k.heute = true;
  }
  const RK = KIF.map(id => ({ cls: KI_FARBE(id), name: KN(id) }));
  const titel = k => woche ? `Woche ab ${tagKurz(k.key)}` : lang(k.key), kurz = k => !woche && k.heute ? "heute" : tagKurz(k.key), ant = k => k.w.reduce((p, q) => p + q, 0);
  const fotoB = B.map(k => ({ kurz: kurz(k), heute: k.heute, w: [k.b, k.n - k.b],
    tip: `${titel(k)}: ${nf(k.n)} ${ein(k.n, "Foto", "Fotos")} geprüft, ${nf(k.b)} brauchbar, ${nf(k.n - k.b)} aussortiert.` }));
  const antB = B.map(k => ({ kurz: kurz(k), heute: k.heute, w: k.w, tip: `${titel(k)}: ${nf(ant(k))} ${ein(ant(k), "Antwort", "Antworten")}` + k.w.map((v, i) => v ? `, ${RK[i].name} ${nf(v)}` : "").join("") + (k.h ? `. ${nf(k.h)} Fotos aus dem Gedächtnis` : "") + "." }));
  const aufB = B.map(k => ({ kurz: kurz(k), heute: k.heute, w: [k.aj, k.an], tip: `${titel(k)}: Josua ${nf(k.aj)}, Nuria ${nf(k.an)} Aufrufe.` }));
  const legende = RK.filter((r, i) => B.some(k => k.w[i])).map(r => `<li><i class="${r.cls}"></i>${esc(r.name)}</li>`).join("");
  /* Gedächtnis-Wachstum: bekannte Punkte (Tagesende, nachgezählt, heute) */
  const P = T.map((x, i) => x.g ? { i, v: x.g, tip: `${lang(x.d)}: ${nf(x.g)} brauchbare Fotos im Gedächtnis.` } : null).filter(Boolean);
  /* Zahlen im Zeitraum */
  const gesamt = T.reduce((a, x) => a + x.n, 0), gut = T.reduce((a, x) => a + x.b, 0), aktiv = T.filter(x => x.n > 0).length, rek = T.reduce((b, x) => x.n > b.n ? x : b, T[0]);
  const dazu = P.length > 1 ? P[P.length - 1].v - P[0].v : null, erstAnt = [...VA.keys()].sort()[0] || heute;
  const kpi = (id, label, wert, unter) => `<div class="kpi" data-k="${id}"><span class="kpi-l">${label}</span><b class="kpi-w">${wert}</b>${unter ? `<span class="kpi-u">${unter}</span>` : ""}</div>`;
  const zeitText = Z[2] ? `letzte ${Z[1]}` : `seit ${datumT(Date.parse(erster + "T12:00:00Z"))}`;
  const kpis = [kpi("z-ges", "Geprüft im Zeitraum", nf(gesamt), `${ein(gesamt, "Foto", "Fotos")}, ${esc(zeitText)}`),
    kpi("z-schnitt", "Ø an Prüftagen", nf(Math.round(gesamt / Math.max(1, aktiv))), `${ein(aktiv, "Foto", "Fotos")}, an ${nf(aktiv)} von ${nf(T.length)} ${ein(T.length, "Tag", "Tagen")} geprüft`),
    kpi("z-rek", "Bester Tag", rek && rek.n ? nf(rek.n) : "–", rek && rek.n ? esc(lang(rek.d)) : "noch keine Prüfungen"),
    kpi("z-dazu", "Gedächtnis gewachsen", dazu == null ? "–" : (dazu > 0 ? "+" : "") + nf(dazu), dazu == null ? "noch zu wenig Tage" : `brauchbare Fotos, jetzt ${nf(s.fotos)}`)].join("");
  /* Tabelle: jeder Tag, neuster oben */
  const KS = KIF.filter((id, i) => T.some(x => x.w && x.w[i]));
  const kopf = `<tr><th scope="col">Tag</th><th scope="col">Fotos geprüft</th><th scope="col">Brauchbar</th><th scope="col">Gedächtnis</th><th scope="col">Antworten der KIs</th>${KS.map(id => `<th scope="col">${esc(KN(id))}</th>`).join("")}<th scope="col">Aus dem Gedächtnis</th><th scope="col">Aufrufe Josua</th><th scope="col">Aufrufe Nuria</th></tr>`;
  const zeilen = [...T].reverse().map(x => `<tr${x.heute ? ' class="heute"' : ""}><th scope="row">${esc(lang(x.d))}</th><td>${nf(x.n)}</td><td>${nf(x.b)}</td><td>${x.g ? nf(x.g) : "–"}</td><td>${x.w ? nf(antw(x)) : "–"}</td>${KS.map(id => `<td>${x.w ? nf(x.w[KIF.indexOf(id)]) : "–"}</td>`).join("")}<td>${x.h == null ? "–" : nf(x.h)}</td><td>${nf(x.aj)}</td><td>${nf(x.an)}</td></tr>`).join("");
  const wahlLinks = ZEITRAUM.map(([k, name]) => `<a href="?zeit=${k}#verlauf"${k === Z[0] ? ' aria-current="page"' : ""}>${name}</a>`).join("");
  const je = woche ? "pro Woche" : "pro Tag", zeig = `Zeig auf ${woche ? "eine Woche" : "einen Tag"} oder tippe ihn an, dann siehst du alle Zahlen.`.replace("eine Woche oder tippe ihn", "eine Woche oder tippe sie");
  const RF = [{ cls: "f-gut" }, { cls: "f-weg" }], RA = [{ cls: "p-josua" }, { cls: "p-nuria" }], LT = T.map(x => x.d === heute ? "heute" : tagKurz(x.d));
  return `<div class="verlauf-teil" id="verlauf"><div class="dash-kopf"><h3 class="dash-zw">Verlauf</h3><nav class="zeitwahl" aria-label="Zeitraum">${wahlLinks}</nav></div>
<div class="kpis">${kpis}</div>
<div class="karten">
<article class="karte breit"><h3>Geprüfte Fotos ${je}</h3><p class="k-u">Fotos mit fertigem Urteil, davon ${gesamt ? Math.round(gut / gesamt * 100) : 0} % brauchbar. ${zeig}</p>${zweiBreiten(stapelSvg(fotoB, RF, `Geprüfte Fotos ${je}, ${zeitText}, brauchbar und aussortiert`, 1120, 300, 14), stapelSvg(fotoB, RF, `Geprüfte Fotos ${je}, ${zeitText}, brauchbar und aussortiert`, 360, 240, 5))}<ul class="anteile"><li><i class="f-gut"></i>brauchbar</li><li><i class="f-weg"></i>aussortiert</li></ul></article>
</div>
<div class="karten">
<article class="karte"><h3>Antworten der KIs ${je}</h3><p class="k-u">Jedes Foto braucht mindestens zwei Antworten. Gezählt seit dem ${esc(datumT(Date.parse(erstAnt + "T12:00:00Z")))}.</p>${B.some(k => ant(k)) ? stapelSvg(antB, RK, `Antworten der KIs ${je}, ${zeitText}`, 360, 220, 5) + `<ul class="anteile">${legende}</ul>` : `<p class="ruhig">In dieser Zeit hat keine KI geantwortet.</p>`}</article>
<article class="karte"><h3>So wächst das Foto-Gedächtnis</h3><p class="k-u">Brauchbare Fotos im Gedächtnis am Ende jedes Tages.</p>${P.length > 1 ? linieSvg(P, T.length, LT, `Brauchbare Fotos im Gedächtnis, ${zeitText}`, 360, 220, 4) : `<p class="ruhig">Die Kurve beginnt, sobald zwei Tage gezählt sind.</p>`}</article>
<article class="karte"><h3>Aufrufe ${je}</h3><p class="k-u">Wie oft die Lernseiten geöffnet wurden.</p>${stapelSvg(aufB, RA, `Aufrufe ${je}, ${zeitText}, Josua und Nuria`, 360, 220, 5)}<ul class="anteile"><li><i class="p-josua"></i>Josua</li><li><i class="p-nuria"></i>Nuria</li></ul></article>
</div>
<details class="tabelle" id="tab-tage"><summary>Alle Tage als Tabelle (${nf(T.length)})</summary><div class="aufr-w" tabindex="0" role="region" aria-label="Alle Tage als Tabelle"><table class="aufr tab"><thead>${kopf}</thead><tbody>${zeilen}</tbody></table></div></details>
</div>`;
}
function standSeite(s, jetzt, test, wahl) {
  s = s || {};
  const z = x => Number.isFinite(+x) ? Math.max(0, Math.floor(+x)) : 0, nf = n => z(n).toLocaleString("de-CH"), ein = (n, a, b) => z(n) === 1 ? a : b;
  const P = s.pflanzen || {}, H = s.heute || {}, D = 36e5, d0 = jetzt - jetzt % (24 * D), h = new Date(jetzt).getUTCHours();
  const U = "\u00a0Uhr", { uhr, tag, datum, datumT } = zeitFormate();
  const wann = ms => !z(ms) ? "" : datum(ms) === datum(jetzt) ? uhr(ms) + U : (datum(ms) === datum(jetzt + 864e5) ? "morgen " : datum(ms) === datum(jetzt - 864e5) ? "gestern " : datumT(ms) + ", ") + uhr(ms) + U;
  let R = Array.isArray(s.rechnung) ? s.rechnung : null;
  if (!R) { try { R = kiRechnung(s, jetzt); } catch (e) { R = []; } }
  const G = R.find(r => r && r.id === "gesamt") || { fotos: 0, pflanzen: 0, angaben: 0, unbekannt: [] }, KIS = R.filter(r => r && r.id !== "gesamt");
  const total = z(P.total), nach = Math.min(z(P.fertig), total), wartend = Math.min(z(P.wartend), nach), fertig = nach - wartend, rest = total - nach;
  /* «Das musst du tun»: nur Probleme, die Josua selbst lösen kann (Plan einschalten, neuen Schlüssel) */
  const todo = KIS.filter(r => r.id !== "cf" && /402|Schlüssel ungültig/.test(r.grund || "")).map(r => {
    const k = KI_LISTE.find(x => x.id === r.id) || {};
    if (/402/.test(r.grund)) return `<li><b>${esc(r.name)}</b>: nimmt im Moment keine Gratis-Anfragen an (Code 402). ${`Im Konto den Gratis-Plan prüfen${k.link ? ` (<a href="${esc(k.link)}">Konto öffnen</a>)` : ""}.`} Danach unten bei «Selber testen» ${esc(r.name)} und «Testpflanze» wählen: Klappt es, ist ${esc(r.name)} sofort wieder bereit.</li>`;
    return `<li><b>${esc(r.name)}</b>: Der Schlüssel wird abgelehnt. Einen neuen Schlüssel erstellen${k.link ? ` (<a href="${esc(k.link)}">hier</a>)` : ""} und in Cloudflare bei josua-eicher als Secret «${esc(k.secret || "")}» neu eintragen.</li>`;
  });
  const zutun = todo.length ? `<section class="zutun" aria-labelledby="zutun-h"><h2 id="zutun-h">Das musst du tun</h2><ul>${todo.join("")}</ul></section>` : "";
  /* --- jede KI als Zeile --- */
  const kiZeile = r => {
    const st = esc(r.status) + (r.pause && r.stufe !== "an" ? ` bis ${wann(r.pause)}` : ""), cls = { an: "s-an", pause: "s-pause", aus: "s-aus", leer: "s-leer", weg: "s-weg" }[r.stufe] || "s-leer";
    const ca = r.geschaetzt ? "ca. " : "";
    const reicht = r.stufe === "weg" || r.stufe === "leer" ? "" : r.fotos == null ? `<div class="reicht"><b>?</b><small>Grenze unbekannt</small></div>`
      : `<div class="reicht"><b>${r.mehr ? "über " : ca}${nf(r.fotos)}</b><small>${ein(r.fotos, "Foto", "Fotos")} ${/Monat/.test(r.einheit || "") && !z(r.fotos) ? "diesen Monat" : "heute noch"}</small></div>`;
    let bar = "", zahlen = [];
    const genutzt = `heute ${nf(r.heute)} ${ein(r.heute, "Foto", "Fotos")}` + (z(r.texte) ? `, ${nf(r.texte)} ${ein(r.texte, "Text", "Texte")}` : "") + (z(r.wahl) ? `, ${nf(r.wahl)} Karteikarten-Noten` : "");
    if (r.id === "cf") {
      bar = `<div class="mess"><div class="balken" role="img" aria-label="${nf(r.verbraucht)} von ${nf(r.limit)} Neuronen verbraucht"><span style="width:${Math.min(100, Math.round(z(r.verbraucht) / z(r.limit || 1) * 100))}%"></span></div></div>`;
      zahlen = [genutzt, `<b>${r.geschaetzt ? "ca. " : ""}${nf(r.verbraucht)}</b> von ${nf(r.limit)} Neuronen verbraucht, <b>${r.geschaetzt ? "ca. " : ""}${nf(r.uebrig)}</b> übrig`, `${r.geschaetzt ? "ca. " : ""}${nf(r.proFoto)} Neuronen pro Foto (${r.geschaetzt ? "geschätzt, wird gemessen sobald das Tageslimit einmal erreicht ist" : "gemessen"})`, `neu ab ${wann(r.reset)}`];
    } else if (r.stufe !== "weg" && r.stufe !== "leer") {
      if (z(r.limit) && r.uebrig != null && r.einheit !== "Anfragen pro Minute") bar = `<div class="mess"><div class="balken" role="img" aria-label="${nf(z(r.limit) - z(r.uebrig))} von ${nf(r.limit)} ${esc(r.einheit)} gebraucht"><span style="width:${Math.min(100, Math.round((z(r.limit) - z(r.uebrig)) / z(r.limit) * 100))}%"></span></div></div>`;
      zahlen = [genutzt + (z(r.tokHeute) ? `, ${nf(r.tokHeute)} Tokens` : ""),
        r.usd != null ? `<b>${(+r.usd || 0).toFixed(2)} $</b> von ${nf(r.limit)} $ Guthaben gebraucht (geschätzt), reicht noch für ca. <b>${nf(r.vorrat)}</b> Fotos` : r.uebrig != null ? `<b>${nf(r.uebrig)}</b> ${esc(r.einheit)} übrig${z(r.limit) ? ` von ${nf(r.limit)}` : ""}` : "",
        `${r.geschaetzt ? "ca. " : ""}${nf(r.proFoto)} Tokens pro Foto (${r.geschaetzt ? "geschätzt" : "gemessen"}), ${esc(r.basis)}`,
        r.reset ? `neu ab ${wann(r.reset)}` : ""];
    } else zahlen = [r.stufe === "weg" ? "wird nicht mehr gefragt" : "wird übersprungen, bis der Schlüssel eingetragen ist"];
    return `<li class="ki"><h3><i class="${KI_FARBE(r.id)}" aria-hidden="true"></i>${esc(r.name)}${r.rolle && r.rolle !== "im Team" ? ` <span class="rolle">${esc(r.rolle)}</span>` : ""}</h3><p class="status ${cls}" style="margin:0">${st}</p>${reicht}${bar}<p class="zahlen">${zahlen.filter(Boolean).map(x => x.charAt(0) === "<" ? x : x.charAt(0).toUpperCase() + x.slice(1)).join(". ")}.</p></li>`;
  };
  /* --- was im Hintergrund läuft --- */
  const wert = (k, v, u, ku) => `<div><dt>${k}${ku ? `<small>${ku}</small>` : ""}</dt><dd>${v}${u ? `<small>${u}</small>` : ""}</dd></div>`;
  const L = s.laeufe || {}, lauf = (x, leer) => {
    if (!x || !z(x.t)) return [leer, ""];
    const was = x.art === "suchen" ? `${x.wieder ? "nochmals " : ""}nachgeschlagen: ${esc(x.la || "")}${x.fotos != null ? `, ${nf(x.fotos)} Fotos gefunden` : ""}${x.neu != null ? `, ${nf(x.neu)} neu` : ""}`
      : x.art === "nach" ? `${nf(x.geprueft)} alte ${ein(x.geprueft, "Foto", "Fotos")} nachgeprüft (${esc(x.la || "")})${z(x.korrigiert) ? `, ${nf(x.korrigiert)} korrigiert` : ""}` : x.art === "pruefen" ? `${nf(x.geprueft)} ${ein(x.geprueft, "Foto", "Fotos")} geprüft${x.offen != null ? `, ${nf(x.offen)} warten noch` : ""}` : "nichts zu tun (Ruhe)";
    return [wann(x.t), was];
  };
  const [ln, lnw] = lauf(L.nacht, "noch nie"), [lt, ltw] = lauf(L.tag, "noch nie");
  const heuteD = isoTag(jetzt), FT = fotosJeTag(s, heuteD), fotoHeute = (FT.get(heuteD) || { n: 0 }).n;   /* fertig geprüfte Fotos */
  const antwHeute = z(H.cf) + KIS.filter(r => r.id !== "cf").reduce((a, r) => a + z(r.heute), 0);   /* Antworten der KIs */
  const seit = (datum(d0) === datum(jetzt) ? "" : "gestern ") + uhr(d0) + U;
  const lauft = `<dl class="werte" id="hinter" data-live>
${wert("Foto-Prüfung", `${nf(fotoHeute)} neu geprüft`, `${nf(antwHeute)} ${ein(antwHeute, "Antwort", "Antworten")} der KIs, ${nf(H.hit)} Fotos aus dem Gedächtnis`, `seit ${seit}`)}
${wert("Zwei KIs waren einig", nf(H.rEinig), z(H.rDritte) ? `${nf(H.rDritte)} Mal hat eine dritte entschieden` : "", "das Urteil gilt sofort")}
${wert("Zu unklar, aussortiert", nf(H.rUneinig), "", "drei KIs, drei Meinungen")}
${wert("Gemini hat allein entschieden", nf(H.rAllein), "", "wenn keine Gratis-KI frei war")}
${wert("Angaben ausfüllen", `${nf(H.angaben)} Mal`, z(H.angabenLeer) ? `${nf(H.angabenLeer)} Mal ohne freie KI` : "", "/api/angaben")}
${wert("«Stimmt etwas nicht?»", `${nf(H.pruefen)} Mal`, z(H.pruefenLeer) ? `${nf(H.pruefenLeer)} Mal ohne freie KI` : "", "/api/pruefen")}
${wert("«Mich abfragen»", `${nf(H.fragen)} Mal`, z(H.fragenLeer) ? `${nf(H.fragenLeer)} Mal ohne freie KI` : "", "/api/pw-fragen")}
${wert("Rechtschreibung prüfen", `${nf(H.korrektur)} Mal`, z(H.korrekturLeer) ? `${nf(H.korrekturLeer)} Mal ohne freie KI` : "", "/api/pw-korrektur")}
${wert("Karteikarten-Wahl", `${nf(H.wahl)} Noten`, "", "das beste Foto pro Karte")}
${wert("Lern-Erinnerungen", `${nf(s.erinnerungen)} ${ein(s.erinnerungen, "Gerät", "Geräte")}`, z(H.push) ? `heute ${nf(H.push)} Mal erinnert` : "", "Nachricht zur gewählten Zeit")}
${wert("Fehler bei Anfragen", nf(H.fehler), "", "danach springt eine andere KI ein")}
${wert("Nachtschicht", ln, lnw, `heute ${nf(H.nacht)} ${ein(H.nacht, "Foto", "Fotos")} geprüft`)}
${wert("Tagschicht", lt, ltw, "schlägt Pflanzen nach, ohne KI")}
${wert("Warteschlange", `${nf(s.offen)} ${ein(s.offen, "Foto", "Fotos")}`, wartend ? `bei ${nf(wartend)} ${ein(wartend, "Pflanze", "Pflanzen")}` : "", "warten auf eine freie KI")}
${wert("Gedächtnis", `${nf(s.fotos)} brauchbar`, `${nf(s.unklar)} aussortiert`, "wird laufend nachgeprüft")}
</dl>`;
  /* Warteschlange nur zeigen, wenn etwas wartet */
  const F = (Array.isArray(s.fehler) ? s.fehler : []).filter(f => f && z(f.t) > jetzt - 24 * D).slice(-8).reverse();
  /* Speichern ins Konto (Lernseiten): Meldungen der letzten 14 Tage, die neusten zuerst */
  const KM = (Array.isArray(s.kontoMeld) ? s.kontoMeld : []).filter(x => x && z(x.t)).slice(-12).reverse();
  const kmSeite = x => x.s === "nuria" ? "Nuria" : "Josua", kmArt = { up: "Speichern", down: "Abgleichen", first: "nach dem Anmelden" };
  const KO = s.kontoOk && typeof s.kontoOk === "object" ? s.kontoOk : {}, okText = k => z(KO[k]) ? wann(z(KO[k])) : "";
  /* offen = auf dieser Seite war die letzte Meldung ein Fehler und danach kam kein «klappt» mehr */
  const kmOffen = ["josua", "nuria"].map(k => KM.find(x => x.s === k)).filter(x => x && x.c !== "ok" && z(KO[x.s]) < z(x.t));
  /* Solange die Lernseite offen ist, versucht sie es weiter und meldet sich alle 10 Minuten. Kam 6 Stunden nichts mehr, hat seither niemand mehr angemeldet gelernt: kein laufendes Problem. */
  const kmLaeuft = x => z(x.t) > jetzt - 6 * 36e5, kmProblem = kmOffen.some(kmLaeuft);
  const kontoGut = !kmOffen.length, kontoZuletzt = ["josua", "nuria"].filter(okText).map(k => `${k === "nuria" ? "Nuria" : "Josua"} ${okText(k)}`).join(", ");
  const kontoK = (kontoGut ? `<p class="ruhig">${kontoZuletzt ? `Klappt. Zuletzt gespeichert: ${esc(kontoZuletzt)}.` : KM.length ? "Klappt wieder." : "Keine Probleme gemeldet. Sobald jemand angemeldet lernt, steht hier, wann zuletzt gespeichert wurde."}</p>`
    : kmOffen.map(x => kmLaeuft(x) ? `<p class="warn">${kmSeite(x)}: Das Speichern klappt nicht: ${esc(x.c)} (${esc(wann(z(x.t)))}). Die Lernseite behält alles auf dem Gerät und versucht es weiter.</p>`
      : `<p class="ruhig">${kmSeite(x)}: Beim letzten Mal (${esc(wann(z(x.t)))}) klappte das Speichern nicht, seither hat niemand mehr angemeldet gelernt. Öffne die Lernseite und melde dich an, dann steht hier, ob es wieder geht.</p>`).join(""))
    + (KM.length ? `<ul class="fehler">${KM.slice(0, 8).map(x => `<li><time>${esc(wann(z(x.t)))}</time><span>${kmSeite(x)}, ${esc(kmArt[x.a] || x.a)}: ${x.c === "ok" ? "klappt wieder" : esc(x.c) + (x.m ? " – " + esc(x.m) : "") + (x.on === false ? " (offline)" : "")}</span></li>`).join("")}</ul>` : "");
  const fehler = F.length ? `<ul class="fehler">${F.map(f => `<li><time>${uhr(z(f.t))}</time><span>${esc(f.wo)}: ${esc(f.m)}</span></li>`).join("")}</ul>` : `<p class="ruhig">Keine Fehler in den letzten 24 Stunden.</p>`;
  /* --- Live-Statistik: Kacheln und Diagramme. ki-live.js holt die Seite jede Minute neu und tauscht alle Teile mit data-live aus --- */
  const pz = (a, b) => z(b) > 0 ? Math.round(z(a) / z(b) * 100) : 0;
  /* Noch zu prüfen: Warteschlange + geschätzte Fotos der Pflanzen, die noch nicht nachgeschlagen sind
     (so viele, wie bisher im Schnitt pro nachgeschlagene Pflanze gefunden wurden) */
  const HG = (s.extra && Array.isArray(s.extra.haengt) ? s.extra.haengt : []).filter(x => x && x.la);   /* Pflanzen ohne Treffer bei der Fotosuche */
  const gefunden = z(s.fotos) + z(s.unklar) + z(s.offen), nochPfl = Math.max(0, total - nach - HG.length), nochSuche = nach ? Math.round(nochPfl * gefunden / nach) : 0, nochAlle = z(s.offen) + nochSuche;
  const kpi = (id, label, wert, unter, extra, warn) => `<div class="kpi${warn ? " warn" : ""}" data-k="${id}"><span class="kpi-l">${label}</span><b class="kpi-w">${wert}</b>${unter ? `<span class="kpi-u">${unter}</span>` : ""}${extra || ""}</div>`;
  const bereit = KIS.filter(r => r.stufe === "an"), pausiert = KIS.filter(r => r.stufe === "pause" || r.stufe === "aus");
  const hit = z(H.hit), geprueftAlle = z(s.fotos) + z(s.unklar);
  const AUF = s.aufrufe || {};
  /* Tempo: fertig geprüfte Fotos an den Prüftagen der letzten 14 Tage (oder heute, wenn schneller) */
  const FT14 = tageVonBis(isoTag(jetzt - 13 * 864e5), heuteD).map(d => (FT.get(d) || { n: 0 }).n), aktiv14 = FT14.filter(Boolean), tempo = Math.max(fotoHeute, aktiv14.length ? Math.round(aktiv14.reduce((a, b) => a + b, 0) / aktiv14.length) : 0);
  const fertigText = tempo ? `fertig ca. am ${datumT(jetzt + Math.ceil(nochAlle / tempo) * 864e5)}` : ein(nochAlle, "Foto", "Fotos");
  const nachtT = d0 + 21 * D, nachtLaeuft = h >= 21;
  const tiles = [
    kpi("moeglich", "Heute noch möglich", `ca. ${nf(G.fotos)}`, `${ein(G.fotos, "Foto", "Fotos")}, etwa ${nf(G.pflanzen)} ${ein(G.pflanzen, "Pflanze", "Pflanzen")}`),
    kpi("geprueft", "Heute neu geprüft", nf(fotoHeute), fotoHeute ? `${ein(fotoHeute, "Foto", "Fotos")}, ${nf((FT.get(heuteD) || {}).b)} brauchbar` : nochAlle ? "noch keine Fotos" : "nichts zu tun, alles ist geprüft"),
    kpi("brauchbar", "Brauchbare Fotos", nf(s.fotos), `${pz(s.fotos, geprueftAlle)} % von ${nf(geprueftAlle)} geprüften`),
    kpi("noch", "Noch zu prüfen", nochAlle ? `${nochSuche ? "ca. " : ""}${nf(nochAlle)}` : "0", !nochAlle ? "alle gefundenen Fotos sind geprüft" : `${fertigText}${nochSuche ? `, davon ${nf(s.offen)} in der Warteschlange` : ""}`),
    kpi("pflanzen", "Pflanzen fertig", `${nf(fertig)} von ${nf(total)}`, HG.length ? `ohne Fotos: ${esc(HG.slice(0, 2).map(x => x.la).join(", "))}${HG.length > 2 ? ` und ${HG.length - 2} mehr` : ""}` : fertig === total ? "alle haben geprüfte Fotos" : `${nf(total - fertig)} ${ein(total - fertig, "fehlt", "fehlen")} noch`),
    kpi("kis", "KIs bereit", `${bereit.length} von ${KIS.filter(r => r.stufe !== "weg" && r.stufe !== "leer").length}`, pausiert.length ? `Pause: ${esc(pausiert.map(r => r.name).join(", "))}` : "alle bereit", "", !bereit.length),
    kpi("konto", "Speichern ins Konto", kontoGut ? (kontoZuletzt || KM.length ? "klappt" : "–") : kmProblem ? "Problem" : "offen", kontoGut ? (kontoZuletzt ? esc(kontoZuletzt) : KM.length ? "klappt wieder" : "noch keine Meldung") : esc(kmOffen.map(x => `${kmSeite(x)}, zuletzt ${wann(z(x.t))}`).join(" und ")), "", kmProblem),
    kpi("nacht", "Nachtschicht", nachtLaeuft ? "läuft" : wann(nachtT), nachtLaeuft ? `bis ${uhr(d0 + 24 * D)}${U}, heute ${nf(H.nacht)} ${ein(H.nacht, "Foto", "Fotos")}` : `beginnt <span data-bis="${z(nachtT)}">${wann(nachtT)}</span>`)
  ].join("");
  /* KIs in fester Reihenfolge (die Farbe gehört zur KI, nie zum Rang) */
  const KIF = ["cf", ...KIS.filter(r => r.id !== "cf").map(r => r.id)];
  const KN = id => (KIS.find(r => r.id === id) || {}).name || (id === "cf" ? "Cloudflare" : id);
  const tagK = d => d === "heute" ? "heute" : String(d || "").slice(8, 10).replace(/^0/, "") + "." + String(d || "").slice(5, 7).replace(/^0/, "") + ".";
  const verlaufTeil = verlaufHtml(s, jetzt, wahl, { z, nf, ein, KIF, KN, H, hit, datumT });
  /* Kontingent jeder KI: Balken, Status, Countdown bis frei und bis neu */
  const kont = KIS.map(r => {
    let p = null;
    if (r.id === "cf") p = pz(r.verbraucht, r.limit);
    else if (z(r.limit) && r.uebrig != null && r.einheit !== "Anfragen pro Minute") p = pz(z(r.limit) - z(r.uebrig), r.limit);
    const cls = { an: "s-an", pause: "s-pause", aus: "s-aus", leer: "s-leer", weg: "s-weg" }[r.stufe] || "s-leer";
    const bis = z(r.pause) > jetzt && r.stufe !== "an" && Math.abs(z(r.pause) - z(r.reset)) > 6e4 ? ` · frei <span data-bis="${z(r.pause)}">${wann(r.pause)}</span>` : "";
    const neu = z(r.reset) > jetzt ? ` · neu <span data-bis="${z(r.reset)}">${wann(r.reset)}</span>` : "";
    return `<li><div class="kk"><span class="kn"><i class="${KI_FARBE(r.id)}" aria-hidden="true"></i>${esc(r.name)}</span><span class="status ${cls}">${esc(r.status || "")}</span></div>
<div class="kbar" role="img" aria-label="${p == null ? "Grenze nicht bekannt" : p + " Prozent verbraucht"}"><i class="${KI_FARBE(r.id)}" style="width:${p == null ? 0 : Math.max(p ? 2 : 0, p)}%"></i></div>
<div class="kz"><span>${p == null ? "Grenze nicht bekannt" : `${p} % verbraucht`}${bis}${neu}</span><span><b>${nf(r.heute)}</b> ${ein(r.heute, "Foto", "Fotos")}${z(r.texte) ? ` · <b>${nf(r.texte)}</b> ${ein(r.texte, "Text", "Texte")}` : ""}${z(r.tokHeute) ? ` · <b>${nf(r.tokHeute)}</b> Tokens` : ""}</span></div></li>`;
  }).join("");
  /* Woher die Fotos kommen */
  const QN = h => /wikimedia/.test(h) ? "Wikimedia Commons" : /plantnet/.test(h) ? "Pl@ntNet" : /inaturalist/.test(h) ? "iNaturalist" : /openverse/.test(h) ? "Openverse" : /gbif/.test(h) ? "GBIF" : h || "andere";
  const QM = {}; (Array.isArray(s.quellen) ? s.quellen : []).forEach(q => { const k = QN(String(q && q.h || "")); QM[k] = QM[k] || { n: 0, b: 0 }; QM[k].n += z(q.n); QM[k].b += z(q.b); });
  const QL = Object.entries(QM).sort((a, b) => b[1].n - a[1].n), qmax = Math.max(1, ...QL.map(x => x[1].n));
  const quellenBalken = QL.length ? `<ul class="qbars">${QL.map(([k, q]) => `<li><div class="kz"><span><b>${esc(k)}</b></span><span>${nf(q.b)} von ${nf(q.n)} brauchbar · ${pz(q.b, q.n)} %</span></div><div class="qb" role="img" aria-label="${nf(q.b)} von ${nf(q.n)} brauchbar"><i class="alle" style="width:${pz(q.n, qmax)}%"></i><i class="gut" style="width:${pz(q.b, qmax)}%"></i></div></li>`).join("")}</ul>` : `<p class="ruhig">Noch keine Fotos geprüft.</p>`;
  const alt = z(s.zeit) && jetzt - z(s.zeit) > 9e4 ? `<span class="live-alt">Fotos gezählt um ${uhr(z(s.zeit))}${U}</span>` : "";
  /* --- noch mehr Zahlen: Trends, Rekorde, Prognose, Zeitplan als Countdown und Karten mit Details --- */
  const X = s.extra || {}, XA = X.alter || {}, XP = X.pfl || {}, T1 = 864e5;
  const vor = ms => { const m = Math.max(0, Math.round((jetzt - ms) / 6e4)); return m < 60 ? `vor ${m} Min.` : m < 2880 ? `vor ${Math.round(m / 60)} Std.` : `vor ${Math.round(m / 1440)} Tagen`; };
  const VL = (Array.isArray(s.verlauf) ? s.verlauf : []).slice(-13).concat([{ h: hit, a: H.angaben, p: H.pruefen, w: H.wahl, e: H.fehler, n: H.nacht, np: H.np, npk: H.npk }]), su = k => VL.reduce((a, v) => a + z(v && v[k]), 0);
  const balkenListe = (L, sum) => `<ul class="qbars">${L.map(([name, n, cls]) => `<li><div class="kz"><span><b>${esc(name)}</b></span><span>${nf(n)} · ${pz(n, sum)} %</span></div><div class="qb" role="img" aria-label="${esc(name)}: ${pz(n, sum)} Prozent"><i class="${cls || "gut"}" style="width:${Math.max(n ? 1 : 0, pz(n, sum))}%"></i></div></li>`).join("")}</ul>`;
  const fuss = t => t ? `<p class="k-u k-fuss">${t}</p>` : "";
  const leer = t => `<p class="ruhig">${t}</p>`;
  const dlist = L => `<dl class="det">${L.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
  /* Was auf den Fotos ist */
  const AN = { pflanze: "Ganze Pflanze", blatt: "Blatt", bluete: "Blüte", "": "Aussortiert" };
  const AR = (Array.isArray(X.arten) ? X.arten : []).map(a => ({ k: String(a && a.k || ""), n: z(a && a.n) })).sort((a, b) => b.n - a.n), asum = AR.reduce((a, x) => a + x.n, 0);
  const artenK = asum ? balkenListe(AR.map(a => [AN[a.k] || a.k, a.n, a.k ? "gut" : "weg"]), asum) : leer("Noch keine Fotos geprüft.");
  /* Wer entschieden hat */
  const vg = { cf: 0, zwei: 0, allein: 0, uneinig: 0, unklar: 0, andere: 0 }, stimmen = {};
  (Array.isArray(X.von) ? X.von : []).forEach(x => { const v = String(x && x.v || ""), n = z(x && x.n);
    if (v === "cf") vg.cf += n; else if (v === "uneinig") vg.uneinig += n; else if (v === "unklar" || v === "weg") vg.unklar += n;
    else if (v.includes("+")) { vg.zwei += n; v.split("+").forEach(id => { stimmen[id] = (stimmen[id] || 0) + n; }); } else if (KIF.includes(v)) { vg.allein += n; stimmen[v] = (stimmen[v] || 0) + n; } else vg.andere += n; });
  const vsum = Object.values(vg).reduce((a, b) => a + b, 0);
  const vonK = vsum ? balkenListe([["Cloudflare allein (früher)", vg.cf], ["Zwei KIs einig", vg.zwei], ["Bezahlte KI allein", vg.allein], ["Drei KIs uneinig", vg.uneinig, "weg"], ["Foto nicht ladbar oder gelöscht", vg.unklar, "weg"], ["Ältere Urteile", vg.andere, "alle"]].filter(x => x[1]), vsum)
    + fuss(Object.keys(stimmen).length ? "Stimmen der KIs: " + KIF.map(id => [id, stimmen[id] || 0]).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${esc(KN(id))} <b>${nf(n)}</b>`).join(" · ") : "") : leer("Noch keine Urteile.");
  /* Warteschlange im Detail */
  const OF = Array.isArray(X.offen) ? X.offen : [], PN = ["Gerade geöffnet, kommt zuerst", "Neu nachgeschlagen", "Neue Fotos bekannter Pflanzen"], TN = { pflanze: "ganze Pflanze", blatt: "Blatt", bluete: "Blüte" };
  const osum = OF.reduce((a, o) => a + z(o && o.n), 0), byT = {};
  OF.forEach(o => { const t = String(o && o.typ || "?"); byT[t] = (byT[t] || 0) + z(o && o.n); });
  const oAlt = OF.reduce((m, o) => z(o && o.alt) && (!m || z(o.alt) < m) ? z(o.alt) : m, 0), oWieder = OF.reduce((a, o) => a + z(o && o.wieder), 0);
  const warteK = osum ? balkenListe([0, 1, 2].map(p => [PN[p], OF.filter(o => z(o && o.p) === p).reduce((a, o) => a + z(o.n), 0)]).filter(x => x[1]), osum)
    + fuss(`Gesucht: ${Object.entries(byT).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${esc(TN[t] || t)} <b>${nf(n)}</b>`).join(" · ")}.${oAlt ? ` Das älteste Foto wartet seit ${vor(oAlt).slice(4)}.` : ""}${oWieder ? ` ${nf(oWieder)} ${ein(oWieder, "Foto liess", "Fotos liessen")} sich schon einmal nicht laden.` : ""}`) : leer("Die Warteschlange ist leer.");
  /* Pflanzen */
  const pflK = dlist([["Nachgeschlagen", `${nf(nach)} von ${nf(total)}`], ["Letzte 7 Tage", nf(XP.w)], ["Suche nach neuen Fotos fällig", nf(XP.faellig)], ["Zuletzt nachgeschlagen", z(XP.letzte) ? vor(z(XP.letzte)) : "–"]])
    + (HG.length ? `<p class="warn">Keine Fotos gefunden: ${esc(HG.map(x => x.la).join(", "))}. Die Suche versucht es nach 7 Tagen nochmals. Oft hilft ein genauerer lateinischer Name.</p>` : "");
  /* Wird laufend besser: Nachprüfung alter Fotos und neue Uploads */
  const NS = s.nach && typeof s.nach === "object" ? s.nach : {}, NL = (Array.isArray(NS.log) ? NS.log : []).filter(x => x && x.la).slice(-6).reverse(), WASN = { pflanze: "ganze Pflanze", blatt: "Blatt", bluete: "Blüte", weg: "Foto gelöscht", "": "aussortiert" };
  const besserK = dlist([["Heute nachgeprüft", `${nf(H.np)} von ${nf(NACH_MAX)}`], ["Heute korrigiert", nf(H.npk)], ["Insgesamt nachgeprüft", nf(NS.n)], ["Insgesamt korrigiert", nf(NS.k)], ["Neue Uploads gefunden", nf(NS.neu)], ["Eine Runde durch alle Fotos", `ca. ${nf(Math.max(1, Math.ceil(geprueftAlle / NACH_MAX)))} Tage`]])
    + (NL.length ? `<h3>Zuletzt korrigiert</h3><ul class="fehler">${NL.map(x => `<li><time>${esc(wann(z(x.t)))}</time><span><i>${esc(x.la)}</i>: ${WASN[x.a] || "?"} → ${WASN[x.b] || "?"}</span></li>`).join("")}</ul>` : `<p class="ruhig">${z(NS.n) ? "Bisher haben die KIs alle Urteile bestätigt." : "Beginnt, sobald kein neues Foto mehr wartet und die ersten Urteile 20 Tage alt sind."}</p>`);
  /* 14 Tage in Zahlen */
  const vierzehn = dlist([["Fotos neu geprüft", nf(FT14.reduce((a, b) => a + b, 0))], ["Aus dem Gedächtnis", nf(su("h"))], ["Angaben ausgefüllt", nf(su("a"))], ["«Stimmt etwas nicht?»", nf(su("p"))], ["Karteikarten-Noten", nf(su("w"))], ["Nachtschicht geprüft", nf(su("n"))], ["Fehler bei Anfragen", nf(su("e"))], ["Alte Fotos nachgeprüft", nf(su("np"))], ["Davon korrigiert", nf(su("npk"))], ["Noten gespeichert, gesamt", nf(X.wahl && X.wahl.n)]]);
  /* Die KIs insgesamt */
  const KS = Array.isArray(s.kis) ? s.kis.filter(Boolean) : [];
  const cfMon = (Array.isArray(s.verlauf) ? s.verlauf : []).filter(v => v && String(v.d).slice(0, 7) === new Date(jetzt).toISOString().slice(0, 7)).reduce((a, v) => a + z(v.cf), 0) + z(H.cf);
  const cfZeile = `<tr><th scope="row"><i class="${KI_FARBE("cf")} kpt" aria-hidden="true"></i>Cloudflare Workers AI<small>Jury, misst in Neuronen statt Tokens</small></th><td>${nf(H.cf)}</td><td>${nf(cfMon)}</td><td>–</td><td>–</td></tr>`;
  const kiTab = KS.length ? `<div class="aufr-w" tabindex="0" role="region" aria-label="Die KIs als Tabelle"><table class="aufr tab"><thead><tr><th scope="col">KI</th><th scope="col">Heute</th><th scope="col">Diesen Monat</th><th scope="col">Gesamt</th><th scope="col">Tokens gesamt</th></tr></thead><tbody>${cfZeile}${KS.map(k => `<tr><th scope="row"><i class="${KI_FARBE(k.id)} kpt" aria-hidden="true"></i>${esc(k.name)}<small>${z(k.t) ? "zuletzt gefragt " + vor(z(k.t)) : "noch nie gefragt"}</small></th><td>${nf(z(k.heute) + z(k.texte))}</td><td>${nf(k.monat)}</td><td>${nf(k.n)}</td><td>${nf(k.tok)}</td></tr>`).join("")}</tbody></table></div>`
    + fuss(`Anfragen für Fotos und Texte. Bei Cloudflare zählen nur die Fotos der letzten 14 Tage${s.cf ? ` (Messung aus ${nf(s.cf.fotoN)} Fotos)` : ""}.`) : leer("Keine KIs eingetragen.");
  const dash = `<section class="dash" id="live" data-live aria-labelledby="live-h">
<div class="dash-kopf"><h2 id="live-h">Live-Statistik</h2><p class="live-z"><span class="puls" aria-hidden="true"></span><span>Aktualisiert <time data-seit="${z(jetzt)}">um ${uhr(jetzt)}${U}</time></span><span class="live-n" id="liveNaechst"></span>${alt}<button type="button" class="live-knopf" id="liveKnopf" hidden>Anhalten</button></p></div>
<div class="kpis">${tiles}</div>
${verlaufTeil}
<h3 class="dash-zw">Heute und insgesamt</h3>
<div class="karten">
<article class="karte breit"><h3>Kontingent der KIs</h3><p class="k-u">Wie viel jede KI heute schon gebraucht hat und wann sie wieder frei ist.</p><ul class="kont">${kont}</ul></article>
<article class="karte"><h3>Was auf den Fotos ist</h3><p class="k-u">So haben die KIs alle geprüften Fotos eingeteilt.</p>${artenK}</article>
<article class="karte"><h3>Woher die Fotos kommen</h3><p class="k-u">Heller Balken: gefunden, dunkler Balken: brauchbar.</p>${quellenBalken}</article>
${osum ? `<article class="karte"><h3>Warteschlange</h3><p class="k-u">${nf(osum)} ${ein(osum, "Foto wartet", "Fotos warten")} auf eine freie KI.</p>${warteK}</article>` : ""}
</div></section>`;
  /* --- Anzuchtplatte --- */
  const satz = !total ? "Die Pflanzenliste fehlt noch." : fertig === total ? `Alle ${nf(total)} Pflanzen sind fertig geprüft.` : `${nf(fertig)} von ${nf(total)} Pflanzen ${ein(fertig, "ist", "sind")} fertig geprüft.`;
  const topf = (n, c) => (c ? `<i class="${c}"></i>` : "<i></i>").repeat(n), mulde = (n, c) => (c ? `<b class="${c}"></b>` : "<b></b>").repeat(n);
  const pm = (24 - total % 24) % 24, pd = (36 - total % 36) % 36, mulden = mulde(Math.min(pm, pd), "") + (pm > pd ? mulde(pm - pd, "m") : mulde(pd - pm, "d"));
  /* --- Selber testen --- */
  const testbar = KIS.filter(r => r.stufe !== "weg");
  const tz = s.tests || {}, testsUebrig = Math.max(0, z(tz.max || TEST_MAX) - z(tz.heute));
  let erg = "";
  if (test) {
    if (test.fehler) erg = `<div class="ergebnis nein" role="status"><p>${esc(test.fehler)}</p>${test.ms ? `<p>nach ${nf(test.ms)} ms</p>` : ""}</div>`;
    else if (test.art === "text") erg = `<div class="ergebnis${test.richtig ? "" : " nein"}" role="status"><p>${esc(test.name)} antwortet: «${esc(test.antwort)}». ${test.richtig ? "Richtig." : "Erwartet war «Feldahorn»."}</p><p>Dauer ${nf(test.ms)} ms</p></div>`;
    else { const W = { pflanze: "ganze Pflanze", blatt: "Blatt", bluete: "Blüte", x: "anderes", unklar: "unklar" };
      erg = `<div class="ergebnis${test.richtig ? "" : " nein"}" role="status"><p>${esc(test.name)} sieht auf dem Foto von <i>${esc(test.la)}</i>: ${esc(W[test.antwort] || test.antwort)}. ${test.richtig ? "Gleich wie die Jury." : `Die Jury sagte: ${esc(W[test.erwartet] || test.erwartet)}.`}</p>${test.roh ? `<p class="klein">Antwort im Wortlaut: «${esc(test.roh)}»</p>` : ""}<p>Dauer ${nf(test.ms)} ms. <a href="${esc(test.u)}">Testfoto ansehen</a></p></div>`; }
  }
  const sel = test && test.ki || "cf", artSel = test && test.art || "foto";
  const testForm = `<form class="test" method="post" action="/api/fotos-stand">
<label class="z" for="ki">KI</label><select id="ki" name="ki">${testbar.map(r => `<option value="${esc(r.id)}"${r.id === sel ? " selected" : ""}>${esc(r.name)}${r.stufe === "leer" ? " (kein Schlüssel)" : r.stufe === "aus" ? " (am Limit)" : r.stufe !== "an" ? " (Pause)" : ""}</option>`).join("")}</select>
<fieldset style="margin-top:14px"><legend>Was prüfen?</legend><div class="wahl"><label><input type="radio" name="art" value="foto"${artSel !== "text" ? " checked" : ""}><span>Testfoto</span></label><label><input type="radio" name="art" value="text"${artSel === "text" ? " checked" : ""}><span>Testpflanze (Text)</span></label></div></fieldset>
<button type="submit">Test starten</button>
<p class="klein">Testfoto: ein Foto, das die Jury schon sicher beurteilt hat (${nf(s.proben)} bereit). Testpflanze: «Wie heisst Acer campestre auf Deutsch?». Heute noch ${nf(testsUebrig)} von ${nf(tz.max || TEST_MAX)} Tests.</p>${erg}</form>`;
  /* --- Schlüssel --- */
  const CF_WEG = "Cloudflare öffnen: dash.cloudflare.com → Workers &amp; Pages → <b>josua-eicher</b> → Settings → Variables and Secrets → «+ Add». Nur dort: Nurias Seite benutzt dieselben KIs.";
  const schl = KI_LISTE.filter(k => k.secret && !k.eingestellt).map(k => { const r = KIS.find(x => x.id === k.id) || {}, A = KI_ANLEITUNG[k.id] || [];
    return `<details><summary>${esc(k.name)} <small>${r.stufe === "leer" ? "noch kein Schlüssel" : "Schlüssel eingetragen"}</small></summary><ol>
<li><a href="${esc(k.link)}">${esc(k.link.replace(/^https:\/\//, ""))}</a> öffnen. ${esc(A[0] || "")}</li><li>${esc(A[1] || "")}</li>
<li>${CF_WEG}</li><li>Typ <b>Secret</b>, Name <code>${esc(k.secret)}</code>, Wert = der kopierte Schlüssel. «Deploy» drücken.</li></ol>
<p class="klein" style="margin:-6px 0 14px">Gratis: ${esc(k.limits)}.</p></details>`; }).join("");
  const ohne = KI_LISTE.filter(k => !k.secret || k.eingestellt).map(k => k.eingestellt ? `<li>${esc(k.name)}: ${esc(k.limits)}. Ein Schlüssel nützt nichts mehr (Secret <code>${esc(k.secret)}</code> kann gelöscht werden).</li>` : `<li>${esc(k.name)}: braucht keinen Schlüssel (${esc(k.limits)}).</li>`).join("");
  const plan = (zeit, text, an) => `<li><span class="zeit">${zeit}</span><span>${text}</span>${an ? '<span class="jetzt">läuft gerade</span>' : ""}</li>`;
  return `<!doctype html><html lang="de-CH"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#edf2ee" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#111b15" media="(prefers-color-scheme: dark)"><meta name="robots" content="noindex">
<title>KI-Übersicht</title><link rel="icon" href="/favicon.svg"><link rel="manifest" href="/ki.webmanifest"><link rel="apple-touch-icon" href="/ki-apple-touch-icon.png"><meta name="apple-mobile-web-app-title" content="KI-Übersicht"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600&display=swap"><style>${STAND_CSS}</style></head>
<body><main><a class="weg" href="/">Zur Lernseite</a><h1>KI-Übersicht</h1>
<p class="intro">Welche KI die Fotos prüft und wie viel heute noch geht. Nur Gemini kostet etwas.</p>
<nav class="sprung" aria-label="Auf dieser Seite"><a href="#live">Heute</a><a href="#verlauf">Verlauf</a><a href="#pflanzen">Pflanzen</a><a href="#konto-abgleich">Konto</a><a href="#testen">Selber testen</a><a href="#die-kis">Die KIs</a><a href="#mehr">Mehr Zahlen</a><a href="#technik">So funktioniert es</a></nav>
${zutun}${dash}
<section class="unten" id="unten"><div class="karten">
<article class="karte breit" id="pflanzen"><h2>Pflanzen</h2><p class="satz">${satz}</p>${wartend ? `<p class="unter">Bei ${nf(wartend)} ${ein(wartend, "Pflanze", "Pflanzen")} warten noch Fotos auf die KI.</p>` : ""}
${total ? `<div class="schale" role="img" aria-label="Anzuchtplatte: ${nf(fertig)} fertig, ${nf(wartend)} mit wartenden Fotos, ${nf(rest)} noch nicht dran">${topf(fertig, "f")}${topf(wartend, "w")}${topf(rest, "")}${mulden}</div>
<ul class="legende"><li><i class="f"></i>${nf(fertig)} fertig geprüft</li><li><i class="w"></i>${nf(wartend)} mit wartenden Fotos</li><li><i></i>${nf(rest)} noch nicht dran</li></ul><p class="klein">Gezählt sind die Pflanzen beider Lernseiten. Schaut jemand eine Pflanze an, kommt sie als Nächste dran.</p>` : ""}${pflK}</article>
<article class="karte breit" id="besser"><h2>Wird laufend besser</h2><p class="h2-unter">Die Gratis-KIs schauen alte Fotos immer wieder an und korrigieren Fehler. So helfen auch neue, bessere Modelle bei den alten Fotos.</p><div id="besserliste" data-live>${besserK}</div></article>
<article class="karte" id="konto-abgleich"><h2>Speichern ins Konto</h2><p class="h2-unter">Ob die Lernseiten Listen, Lernstand und Aussehen ins Konto speichern können.</p><div id="kontoliste" data-live>${kontoK}</div></article>
<article class="karte"><h2>Fehler der letzten 24 Stunden</h2><p class="h2-unter">Die neusten zuerst.</p><div id="fehlerliste" data-live>${fehler}</div></article>
<article class="karte"><h2 id="testen">Selber testen</h2><p class="h2-unter">Eine KI ein Foto oder eine Pflanze prüfen lassen und sehen, wie schnell sie antwortet.</p>${testForm}</article>
</div>
<details class="klapp" id="die-kis"><summary><span>Die KIs<small>Status, Verbrauch und Modell von jeder KI</small></span></summary><div class="karten">
<article class="karte breit"><p class="h2-unter">Alle KIs arbeiten gleichberechtigt im Team. Gemini (bezahlt) kommt nur dran, wenn keine Gratis-KI frei ist.</p><ol class="kis" id="kis" data-live>${KIS.map(kiZeile).join("")}</ol></article>
<article class="karte breit k-sys">${kiSteckbriefe(s, nf)}</article>
<article class="karte breit" id="neue-ki"><h2>Neue KI einschalten</h2><p class="h2-unter">Schlüssel holen und in Cloudflare eintragen. Danach arbeitet die KI von selbst mit, ohne dass am Code etwas geändert werden muss. Testen geht bei «Selber testen».</p>${Array.isArray(s.fremd) && s.fremd.length ? `<p class="klein"><b>Achtung:</b> In Cloudflare ${s.fremd.length === 1 ? "steht ein Secret" : `stehen ${s.fremd.length} Secrets`}, das keiner KI gehört (beginnt mit ${s.fremd.map(x => `«${esc(x)}…»`).join(", ")}). Wahrscheinlich ist der Name falsch geschrieben: genau so eintragen, wie unten steht.</p>` : ""}${Array.isArray(s.alt) && s.alt.length ? `<p class="klein">Nicht mehr gebraucht, darf in Cloudflare gelöscht werden: ${s.alt.map(x => `<code>${esc(x)}</code>`).join(", ")}.</p>` : ""}<div class="schl">${schl}</div></article>
</div></details>
<details class="klapp" id="mehr"><summary><span>Mehr Zahlen<small>Hintergrund-Aufträge, Urteile, KI-Tabelle, Aufrufe</small></span></summary><div class="karten">
<article class="karte"><h2>Was im Hintergrund läuft</h2><p class="h2-unter">Die Aufträge von heute, die von selbst laufen.</p>${lauft}</article>
<article class="karte"><h2>Wer entschieden hat</h2><p class="h2-unter">Von wem das Urteil im Gedächtnis stammt.</p>${vonK}</article>
<article class="karte"><h2>14 Tage in Zahlen</h2><p class="h2-unter">Alles zusammengezählt, heute mit dabei.</p>${vierzehn}</article>
${(a => a ? `<article class="karte">${a}</article>` : "")(aufrufeHtml(s.aufrufe, nf, datumT))}
<article class="karte breit"><h2>Die KIs insgesamt</h2><p class="h2-unter">Wie oft jede KI schon gefragt wurde und wie viele Tokens sie gebraucht hat.</p>${kiTab}</article>
</div></details>
<details class="klapp" id="technik"><summary><span>So funktioniert es<small>Ablauf, Zeitplan, Technik und Begriffe</small></span></summary><div class="karten">
<article class="karte breit k-sys">${systemSeite(s, nf)}</article>
<article class="karte"><h2>So entscheiden die KIs</h2><ol class="zus">
<li><b>Zwei müssen einig sein</b><span>Reihenfolge: Cloudflare → ${RESERVE_NAMEN}. Jedes Foto beginnt bei einer anderen KI, damit alle gleichzeitig arbeiten. Cloudflare fragt dafür bis zu drei eigene Modelle.</span></li>
<li><b>Uneinig: eine dritte entscheidet</b><span>Es zählt die Mehrheit. Sagen drei KIs drei verschiedene Dinge, kommt das Foto nicht auf die Lernseite.</span></li>
<li><b>Nur eine KI frei: Foto wartet</b><span>Ihre Stimme wird gemerkt. Danach braucht es nur noch eine zweite.</span></li>
<li><b>Gemini darf allein entscheiden</b><span>Aber nur, wenn keine Gratis-KI mehr frei ist. Ein Foto kostet ca. 0.00014 $.</span></li>
</ol><p class="klein">Angaben ausfüllen: Cloudflare und eine zweite KI. Felder, bei denen sie uneinig sind, bleiben leer. Mit «Fotos neu prüfen lassen» auf der Lernseite kannst du die Urteile einer Pflanze verwerfen.</p></article>
<article class="karte" id="zeitplan"><h2>Zeitplan</h2><ol class="plan">${plan(`${uhr(d0 + 5 * D)}–${uhr(d0 + 19.75 * D)}`, "Alle 15 Minuten wird die nächste Pflanze nachgeschlagen.", h >= 5 && h < 20)}${plan(`${uhr(d0 + 4 * D)}–${uhr(d0 + 20.95 * D)}`, "Tagesprüfung: Jede Minute werden bis zu 8 wartende Fotos gleichzeitig geprüft, verteilt auf alle freien KIs.", h === 4 || h === 20)}${plan(`${uhr(d0 + 21 * D)}–${uhr(d0 + 24 * D)}`, "Nachtschicht: Die KI prüft die wartenden Fotos.", h >= 21)}${plan(uhr(d0 + 24 * D), "Das Tageslimit von Cloudflare beginnt neu.", false)}</ol>
<p class="klein">Nach 30 Tagen sucht die Nachtschicht für jede Pflanze die neusten Uploads. Wartet kein neues Foto, prüfen die Gratis-KIs alte Fotos nach: bis ${nf(NACH_MAX)} pro Tag, die Hälfte davon in der Nacht. Warten neue Fotos, sind es nebenbei bis ${nf(NACH_NEBEN)} pro Tag. Gemini macht dabei nie mit.</p></article>
</div></details></section>
<p class="stand">Stand: ${tag(z(s.zeit) || jetzt)}, ${uhr(z(s.zeit) || jetzt)}${U}. <a href="/api/fotos-stand">Neu laden</a>. <a href="/api/fotos-stand?json">Als JSON</a></p></main><script src="/ki-live.js" defer></script></body></html>`;
}
/* Foto-Endpunkte: alles läuft im Foto-Gedächtnis (eine Instanz für alle Seiten) */
/* Meldung der Lernseite: Speichern ins Konto (Firebase) hat nicht geklappt oder klappt wieder. Nur kurze, bereinigte Texte. */
/* Lern-Erinnerung: GET = öffentlicher Schlüssel, POST {e, an, zeit} = ein- oder ausschalten, POST {e, test} = Probe */
async function erinnerungApi(req, env) {
  const J = (o, status = 200) => Response.json(o, { status, headers: { "cache-control": "no-store" } });
  if (!env.FOTOS) return J({ fehler: "aus" }, 503);
  const st = env.FOTOS.get(env.FOTOS.idFromName("alle"));
  if (req.method === "GET") return J(await st.erinnerungKey());
  let b = null; try { const t = await req.text(); if (t.length > 2000) throw 0; b = JSON.parse(t); } catch (e) { return J({ fehler: "ungültig" }, 400); }
  const e = typeof (b && b.e) === "string" ? b.e : ""; if (!PUSH_HOSTS.test(e)) return J({ fehler: "ungültig" }, 400);
  const r = b.test === true ? await st.erinnerungTest(e, SEITE) : b.an === false ? await st.erinnerungWeg(e) : await st.erinnerungSetzen(e, SEITE, b.zeit);
  return J(r, r.ok ? 200 : r.fehler === "ungültig" || r.fehler === "unbekannt" ? 400 : r.fehler === "voll" ? 429 : 502);
}
async function kontoMeldung(req, env) {
  if (!env.FOTOS) return new Response(null, { status: 204 });
  let b = {}; try { b = await req.json(); } catch (e) {}
  const rein = (v, n) => String(v == null ? "" : v).replace(/nutzer\/[^\s/'"]+/g, "nutzer/…").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "…@…").replace(/[<>]/g, "").slice(0, n);
  const s = b.s === "josua" ? "josua" : b.s === "pflanzen" || b.s === "nuria" ? "nuria" : "";
  const a = ["up", "down", "first"].includes(b.a) ? b.a : "";
  const c = rein(b.c, 40);
  if (!s || !a || !/^[a-z][\w-]{1,39}$/i.test(c)) return new Response("Ungültig", { status: 400 });
  try { await env.FOTOS.get(env.FOTOS.idFromName("alle")).kontoMeldung({ s, a, c, m: rein(b.m, 160), on: b.on !== false }); } catch (e) {}
  return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
}
async function fotosApi(env, was, req, seite, wahl) {
  if (!env.FOTOS) return new Response("Foto-Gedächtnis fehlt", { status: 502 });
  let body = {};
  if (req && was === "test") { try { const f = await req.formData(); body = { ki: String(f.get("ki") || "").slice(0, 20), art: String(f.get("art") || "").slice(0, 10) }; } catch (e) {} }
  else if (req) { try { body = await req.json(); } catch (e) {} }
  try {
    const st = env.FOTOS.get(env.FOTOS.idFromName("alle"));
    const test = was === "test" ? await st.test(body) : null;
    const r = was === "pruefen" ? await st.pruefen(body) : was === "liste" ? await st.liste(body) : was === "waehlen" ? await st.waehlen(body) : was === "neu" ? await st.neuPruefen(body) : await st.stand();
    if (r && r.limit) return new Response("Tageslimit", { status: 429 });
    if (seite) return new Response(standSeite(r, Date.now(), test, wahl), { headers: STAND_KOPF });
    return Response.json(r, { headers: { "cache-control": "no-store" } });
  } catch (e) { return new Response("Foto-Gedächtnis: " + String(e && e.message || e).slice(0, 120), { status: 502 }); }
}
export default {
  /* Cron: tagsüber nur nachschlagen (kostet keine KI), nachts (21–24 Uhr UTC = ab 22 Uhr Schweizer Winterzeit, damit tagsüber und abends beim Lernen das Kontingent bleibt) Restkontingent für die Warteschlange */
  async scheduled(controller, env, ctx) {
    if (!env.FOTOS || !LISTE.length) return;
    const st = env.FOTOS.get(env.FOTOS.idFromName("alle"));
    try { await st.erinnern(); } catch (e) {}
    /* jede zehnte Minute gehört den alten Fotos, auch wenn neue warten */
    if (!/^\*\/15/.test(controller.cron) && new Date(controller.scheduledTime || Date.now()).getUTCMinutes() % 10 === 5) try { const n = controller.cron !== TAG_PRUEFEN, r = await st.nachschicht(n, true); if (r.art === "nach") { await st.lauf(n, r); return; } } catch (e) {}
    /* Minutentakt am Tag: zuerst wartende Fotos prüfen; ist nichts zu prüfen, eine Pflanze suchen (neue Pflanzen, fehlende Fotolisten) */
    if (controller.cron === TAG_PRUEFEN) { const r = await st.tagschicht(); if (r.art === "pruefen") { try { await st.lauf(false, { art: "pruefen", geprueft: r.geprueft, offen: r.offen }); } catch (e) {} if (r.offen >= 8) return; } }   /* fast leer: schon die nächste Pflanze suchen, damit nie eine Minute leer läuft */
    const nacht = controller.cron === "* 21-23 * * *", a = await st.arbeit(nacht), info = { art: a.art };
    if (a.art === "suchen") {
      /* Wiederholung nach 30 Tagen: die neusten Uploads. Hat die Pflanze erst wenige gute Fotos, nochmals überall suchen. */
      let c = null; try { c = a.wieder && !a.wenig ? await wkNeuste(a.la) : await wkCands(a.la); } catch (e) {}
      info.la = a.la; info.wieder = !!a.wieder; info.fotos = c && c.cand ? c.cand.length : 0;
      if (c && c.cand.length) { info.neu = (await st.vormerkenPflanze(a.la, a.typ, c.cand.map(x => ({ u: x.u })), a.wieder)).neu;
        try { if (a.wieder) await st.listeErgaenzen(a.la, c.wd && c.wd.wiki, c.cand); else await st.listeMerken(a.la, c.wd && c.wd.wiki, c.cand); } catch (e) {} }
      /* nichts Neues hochgeladen: trotzdem erst in 30 Tagen wieder suchen */
      else if (a.wieder && c) await st.vormerkenPflanze(a.la, a.typ, [], true);
    } else if (a.art === "pruefen") { const r = await st.schicht(); info.geprueft = r.geprueft; info.offen = r.offen; }
    /* sonst nichts zu tun: alte Fotos nachprüfen */
    else { try { const r = await st.nachschicht(nacht); if (r.art === "nach") Object.assign(info, r); } catch (e) {} }
    try { await st.lauf(nacht, info); } catch (e) {}
  },
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) return seitenAufruf(req, env, ctx);
    if (PW_PRIVAT.test(url.pathname)) return pwDatei(req, env);
    /* Herkunft prüfen: andere Webseiten dürfen die KI nicht brauchen. Ausnahme: die Stand-Seite (nur Zahlen, auch per Link aus dem Chat) */
    if (url.pathname.startsWith("/api/") && !(req.method === "GET" && url.pathname === "/api/fotos-stand")) {
      const o = req.headers.get("origin");
      const fs = req.headers.get("sec-fetch-site");
      /* «Origin: null» schicken manche Browser bei Formularen der eigenen Seite: nur mit sec-fetch-site same-origin erlaubt */
      if ((o && o !== url.origin && !(o === "null" && fs === "same-origin")) || fs === "cross-site") return new Response("Nicht erlaubt", { status: 403 });
      /* Drosselung pro Gerät (IP): ein Mensch auf der Seite kommt nie auf 60 KI-Anfragen pro Minute, ein Skript schon.
         So kann niemand die Gratis-Kontingente leeren. Fehlt die Drosselung (z. B. lokal), läuft alles wie vorher. */
      /* die fertige Fotoliste ist nur ein schnelles Nachschauen (ohne KI): nicht bremsen */
      /* der Konto-Speicher ebenfalls nicht: er braucht keine KI und hat eigene Grenzen (eine grosse Lerndoku kommt in vielen Teilen) */
      if (req.method !== "GET" && env.KI_BREMSE && url.pathname !== "/api/fotos-liste" && url.pathname !== "/api/konto") {
        try { const { success } = await env.KI_BREMSE.limit({ key: req.headers.get("cf-connecting-ip") || "?" });
          if (!success) return new Response("Zu viele Anfragen. Bitte eine Minute warten.", { status: 429, headers: { "retry-after": "60", "cache-control": "no-store" } }); } catch (e) {}
      }
    }
    if (url.pathname === "/api/konto") { try { return await kontoApi(req, env); } catch (e) { return Response.json({ code: "unavailable" }, { status: 503, headers: { "cache-control": "no-store" } }); } }
    if (url.pathname === "/api/fotos-pruefen" && req.method === "POST") return fotosApi(env, "pruefen", req);
    if (url.pathname === "/api/fotos-liste" && req.method === "POST") return fotosApi(env, "liste", req);
    /* Stand: Browser bekommt die Seite, Programme JSON (?json erzwingt JSON) */
    if (url.pathname === "/api/fotos-stand" && req.method === "GET") return fotosApi(env, "stand", null, !url.searchParams.has("json") && /text\/html/i.test(req.headers.get("accept") || ""), String(url.searchParams.get("zeit") || "").slice(0, 8));
    if (url.pathname === "/api/pruefen" && req.method === "POST") return pruefen(req, env, ctx);
    if (url.pathname === "/api/pw-vorschlag" && req.method === "POST") return pwVorschlag(req, env, ctx);
    if (url.pathname === "/api/pw-titel" && req.method === "POST") return pwTitel(req, env);
    if (url.pathname === "/api/pw-fragen" && req.method === "POST") return pwFragen(req, env, ctx);
    if (url.pathname === "/api/pw-korrektur" && req.method === "POST") return pwKorrektur(req, env, ctx);
    /* KI-Übersicht: «Selber testen» (Formular, gleiche Herkunft, im Gedächtnis gedrosselt) */
    if (url.pathname === "/api/fotos-stand" && req.method === "POST") return fotosApi(env, "test", req, true);
    if (url.pathname === "/api/fotos-waehlen" && req.method === "POST") return fotosApi(env, "waehlen", req);
    if (url.pathname === "/api/fotos-neu" && req.method === "POST") return fotosApi(env, "neu", req);
    if (url.pathname === "/api/freigabe" || url.pathname.startsWith("/api/freigabe/")) return freigabe(req, env, url.pathname.slice(13).replace(/^\//, ""));
    if (url.pathname === "/api/pw-zugang" && (req.method === "POST" || req.method === "DELETE")) return pwZugang(req, env);
    if (url.pathname === "/api/konto-meldung" && req.method === "POST") return kontoMeldung(req, env);
    if (url.pathname === "/api/erinnerung" && (req.method === "POST" || req.method === "GET")) return erinnerungApi(req, env);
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
      if (!o) {
        try { o = await askFree(env, prompt, la, facts); await textReserve(env, ctx, "angaben", null, null); }
        catch (e) { const t = await textReserve(env, ctx, "angaben", prompt, e); if (t && t.text) { o = aiNorm(pickJson(t.text), la, facts); if (o) o._ki = t.von; } if (!o) throw e; }
      }
      /* keine KI entscheidet allein: eine zweite füllt mit aus, uneinige Felder bleiben leer */
      if (o && !o.unbekannt) {
        const t2 = await zweiteAntwort(env, prompt, o._m, o._ki, "angaben"), b2 = t2 ? aiNorm(pickJson(t2), la, facts) : null;
        o = b2 ? vergleichAngaben(o, b2) : { ...o, allein: true };
        delete o._m; delete o._ki;
      }
      return Response.json(o || { unbekannt: true }, { headers: { "cache-control": "no-store" } });
    } catch (e) {
      const m = String(e && e.message || e);
      return new Response(m.slice(0, 200), { status: /limit|quota|429|neuron/i.test(m) ? 429 : 502 });
    }
  }
};
