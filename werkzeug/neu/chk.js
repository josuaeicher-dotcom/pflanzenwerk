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
